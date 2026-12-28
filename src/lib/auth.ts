import NextAuth, { AuthError } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { compare } from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { needsLoginCode, signInSchema } from '@/types/user';
import { reserveAuthAttempt } from '@/services/authAttempts';
import { LoginStep, verifyLoginCode } from '@/services/loginCode';
import {
	adminSessionSeconds,
	customerSessionSeconds,
	digest,
	newSecret,
	publicAccount,
} from '@/lib/auth-security';

class ExpiredSession extends Error {}

// Même travail bcrypt pour une adresse inconnue. Ce hash ne donne accès à aucun compte.
const invalidHash =
	'$2b$12$DdQNGvdMPEqMxDXSZ.11Hu5CfybBqMDdTApPScYCkkGfRYpYt3/4i';

export const { auth, handlers, signIn, signOut } = NextAuth({
	trustHost:
		process.env.NODE_ENV !== 'production' ||
		Boolean(process.env.AUTH_URL || process.env.NEXTAUTH_URL),
	session: { strategy: 'jwt', maxAge: customerSessionSeconds },
	logger: {
		error(error) {
			if (error instanceof LoginStep) return;
			if (
				error instanceof AuthError &&
				error.cause?.err instanceof ExpiredSession
			)
				return;
			// Les causes détaillées peuvent contenir des identifiants ou une requête Prisma.
			console.error(
				'[auth]',
				error instanceof AuthError ? error.type : error.name,
			);
		},
	},
	providers: [
		Credentials({
			credentials: { email: {}, password: {}, loginCode: {}, resend: {} },
			authorize: async credentials => {
				const parsed = signInSchema.safeParse(credentials);
				if (!parsed.success) return null;
				const { email, password } = parsed.data;
				const user = await prisma.user.findFirst({
					where: { email: { equals: email, mode: 'insensitive' } },
					select: {
						id: true,
						email: true,
						emailVerified: true,
						isAdmin: true,
						password: true,
					},
				});
				const allowed =
					user && (await reserveAuthAttempt(user.id, 'login'));
				const matches = await compare(
					password,
					(allowed && user.password) || invalidHash,
				);
				if (
					!allowed ||
					!matches ||
					!user?.emailVerified ||
					user.email.toLowerCase() !== email
				)
					return null;

				if (needsLoginCode(password, user.isAdmin)) {
					await verifyLoginCode(
						user,
						parsed.data.loginCode,
						parsed.data.resend === 'yes',
					);
				}

				const sid = newSecret();
				const duration = user.isAdmin
					? adminSessionSeconds
					: customerSessionSeconds;
				// Revalider aussi le rôle si le compte a été promu pendant
				// la vérification du mot de passe ou du code.
				await prisma.user.update({
					where: {
						id: user.id,
						isAdmin: user.isAdmin,
						password: user.password,
						emailVerified: { not: null },
					},
					data: {
						authAttempts: { deleteMany: { scope: 'login' } },
						sessions: {
							deleteMany: { expires: { lte: new Date() } },
							create: {
								sessionToken: digest(sid),
								expires: new Date(Date.now() + duration * 1000),
							},
						},
					},
					select: { id: true },
				});
				return { id: user.id, sid };
			},
		}),
	],
	callbacks: {
		jwt({ token, user }) {
			// Aucune donnée personnelle dans le cookie. Ignorer les anciennes
			// sessions et toute donnée transmise par session.update().
			const sid = user && 'sid' in user ? user.sid : token.sid;
			return typeof sid === 'string' ? { sid } : null;
		},
		async session({ token }) {
			if (typeof token.sid !== 'string') throw new Error('Session invalide');
			const active = await prisma.session.findUnique({
				where: {
					sessionToken: digest(token.sid),
					expires: { gt: new Date() },
					user: { emailVerified: { not: null } },
				},
				select: {
					createdAt: true,
					expires: true,
					user: {
						select: { ...publicAccount, isAdmin: true, canReserve: true },
					},
				},
			});
			// Auth.js efface alors le cookie et renvoie une session nulle.
			if (!active) throw new ExpiredSession();
			const { user, createdAt } = active;
			// La limite courte s’applique aussi en cas de promotion après la connexion.
			const expires = user.isAdmin
				? new Date(
						Math.min(
							active.expires.getTime(),
							createdAt.getTime() + adminSessionSeconds * 1000,
						),
					)
				: active.expires;
			if (expires.getTime() <= Date.now()) throw new ExpiredSession();
			return {
				user: { ...user, name: [user.firstname, user.lastname].join(' ') },
				expires: expires.toISOString(),
			};
		},
	},
	events: {
		async signOut(event) {
			if ('token' in event && typeof event.token?.sid === 'string') {
				await prisma.session.deleteMany({
					where: { sessionToken: digest(event.token.sid) },
				});
			}
		},
	},
	pages: { signIn: '/auth', error: '/auth' },
});

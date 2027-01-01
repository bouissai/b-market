import NextAuth, { AuthError } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { authorizeAdmin } from '@/services/adminMfa';
import { prisma } from '@/lib/prisma';
import { needsLoginCode, signInSchema } from '@/types/user';
import { verifyPassword } from '@/services/loginPassword';
import { LoginStep, verifyLoginCode } from '@/services/loginCode';
import {
	adminSessionDeadline,
	rememberedAdminSeconds,
	customerSessionSeconds,
	digest,
	newSecret,
	publicAccount,
} from '@/lib/auth-security';

class ExpiredSession extends Error {}

export const { auth, handlers, signIn, signOut } = NextAuth({
	trustHost:
		process.env.NODE_ENV !== 'production' ||
		Boolean(process.env.AUTH_URL || process.env.NEXTAUTH_URL),
	session: {
		strategy: 'jwt',
		maxAge: Math.max(customerSessionSeconds, rememberedAdminSeconds),
	},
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
			credentials: {
				email: {},
				password: {},
				loginCode: {},
				resend: {},
				remember: {},
				totp: {},
				enrollmentToken: {},
			},
			authorize: async credentials => {
				const parsed = signInSchema.safeParse(credentials);
				if (!parsed.success) return null;
				const { email, password } = parsed.data;
				const user = await verifyPassword(email, password);
				if (!user) return null;
				if (user.isAdmin) return authorizeAdmin(user, parsed.data);
				if (needsLoginCode(password, user.isAdmin)) {
					await verifyLoginCode(
						user,
						parsed.data.loginCode,
						parsed.data.resend === 'yes',
					);
				}

				const sid = newSecret();
				const duration = customerSessionSeconds;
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
			// Ce choix ne vient que du résultat de la vérification TOTP ou du
			// jeton déjà vérifié par Auth.js, jamais de session.update().
			const source = user ?? token;
			if (!('sid' in source) || typeof source.sid !== 'string') return null;
			const remembered =
				'rememberedAdmin' in source && source.rememberedAdmin === true;
			return remembered
				? { sid: source.sid, rememberedAdmin: true }
				: { sid: source.sid };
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
			const { user } = active;
			// Une ancienne session ou un compte promu conserve la limite courte.
			const expires = user.isAdmin
				? adminSessionDeadline(active, token.rememberedAdmin)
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

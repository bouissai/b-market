import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-guards';
import { prisma } from '@/lib/prisma';
import { reserveAuthAttempt } from '@/services/authAttempts';
import { adminAccount } from '@/lib/auth-security';
import { hash, compare } from 'bcryptjs';
import { z } from 'zod';

const owner = process.env.ADMIN_OWNER_ID?.trim();
const secret = z
	.string()
	.max(72)
	.refine(
		v =>
			Array.from(v.trim()).length >= 5 &&
			!v.includes('\0') &&
			Buffer.byteLength(v) <= 72,
	);
const input = z.discriminatedUnion('action', [
	z
		.object({
			action: z.literal('configure'),
			password: secret,
			personal: z.string().min(1).max(1024),
			version: z.number().int().nonnegative(),
		})
		.strict(),
	z
		.object({
			action: z.enum(['grant', 'revoke']),
			password: secret,
			target: z.string().min(1).max(128),
			expectedVersion: z.iso.datetime(),
		})
		.strict(),
]);
const fail = (message: string, status = 403) =>
	NextResponse.json({ message }, { status });
const stale = () =>
	fail('Compte protégé ou données modifiées. Actualisez la page.', 409);

export async function GET() {
	const session = await requireAdmin();
	if (session instanceof NextResponse) return session;
	if (!owner) return fail('Compte propriétaire non configuré.', 503);
	const key = await prisma.adminGrantKey.findUnique({
		where: { id: 1 },
		select: { version: true },
	});
	const protectedAccount = await prisma.user.findFirst({
		where: { id: owner, isAdmin: true, emailVerified: { not: null } },
		select: { id: true },
	});
	if (!protectedAccount) return fail('Compte propriétaire invalide.', 503);
	return NextResponse.json({
		owner: protectedAccount.id === session.user.id,
		ownerId: protectedAccount.id,
		actorId: session.user.id,
		version: key?.version ?? 0,
	});
}

export async function POST(request: Request) {
	const session = await requireAdmin();
	if (session instanceof NextResponse) return session;
	if (!owner) return fail('Compte propriétaire non configuré.', 503);
	const parsed = input.safeParse(await request.json().catch(() => null));
	if (!parsed.success)
		return fail(
			'Vérifiez les champs. Le mot de passe d’attribution exige au moins 5 caractères et 72 octets maximum.',
			400,
		);
	const v = parsed.data;
	try {
		const protectedAccount = await prisma.user.findFirst({
			where: { id: owner, isAdmin: true, emailVerified: { not: null } },
			select: { id: true },
		});
		if (!protectedAccount) return fail('Compte propriétaire invalide.', 503);
		const actor = await prisma.user.findUnique({
			where: {
				id: session.user.id,
				isAdmin: true,
				emailVerified: { not: null },
			},
			select: { email: true, password: true },
		});
		if (!actor) return fail('Accès refusé.');
		if (!(await reserveAuthAttempt(session.user.id, 'grants')))
			return fail('Trop de tentatives. Réessayez dans 15 minutes.', 429);
		if (v.action === 'configure') {
			if (session.user.id !== owner)
				return fail('Seul le propriétaire peut modifier ce mot de passe.');
			if (!(await compare(v.personal, actor.password)))
				return fail('Mot de passe personnel incorrect.');
			if (await compare(v.password, actor.password))
				return fail(
					'Choisissez un mot de passe différent de votre mot de passe personnel.',
					400,
				);
			const digest = await hash(v.password, 12);
			const saved = await prisma.$transaction(
				async tx => {
					const active = await tx.user.findUnique({
						where: {
							id: session.user.id,
							email: actor.email,
							password: actor.password,
							isAdmin: true,
							emailVerified: { not: null },
						},
						select: { id: true },
					});
					if (!active) return false;
					if (!v.version)
						return (
							(
								await tx.adminGrantKey.createMany({
									data: [{ id: 1, hash: digest }],
									skipDuplicates: true,
								})
							).count === 1
						);
					return (
						(
							await tx.adminGrantKey.updateMany({
								where: { id: 1, version: v.version },
								data: { hash: digest, version: { increment: 1 } },
							})
						).count === 1
					);
				},
				{ isolationLevel: 'Serializable' },
			);
			return saved ? NextResponse.json({ version: v.version + 1 }) : stale();
		}
		const key = await prisma.adminGrantKey.findUnique({ where: { id: 1 } });
		if (!key || !(await compare(v.password, key.hash)))
			return fail('Mot de passe d’attribution incorrect ou non configuré.');
		const revoke = v.action === 'revoke';
		if (v.target === session.user.id)
			return fail('Vous ne pouvez pas modifier vos propres droits.');
		const account = await prisma.$transaction(
			async tx => {
				const valid = await tx.adminGrantKey.findUnique({
					where: { id: 1, version: key.version },
					select: { id: true },
				});
				const admin = await tx.user.findUnique({
					where: {
						id: session.user.id,
						isAdmin: true,
						emailVerified: { not: null },
						password: actor.password,
					},
					select: { id: true },
				});
				if (!valid || !admin) return null;
				const [updated] = await tx.user.updateManyAndReturn({
					where: {
						id: v.target,
						isAdmin: revoke,
						NOT: { id: owner },
						emailVerified: revoke ? undefined : { not: null },
						updatedAt: new Date(v.expectedVersion),
					},
					data: { isAdmin: !revoke },
					select: adminAccount,
				});
				if (!updated) return null;
				await tx.session.deleteMany({ where: { userId: v.target } });
				await tx.loginCode.deleteMany({ where: { userId: v.target } });
				await tx.adminEnrollment.deleteMany({
					where: { userId: v.target },
				});
				if (revoke)
					await tx.adminMfa.deleteMany({ where: { userId: v.target } });
				await tx.verificationToken.deleteMany({
					where: { identifier: v.target },
				});
				await tx.adminGrantEvent.create({
					data: {
						actorId: session.user.id,
						targetId: updated.id,
						action: v.action,
					},
				});
				return updated;
			},
			{ isolationLevel: 'Serializable' },
		);
		return account ? NextResponse.json(account) : stale();
	} catch {
		return fail(
			'Modification non confirmée. Actualisez les comptes avant de réessayer.',
			503,
		);
	}
}

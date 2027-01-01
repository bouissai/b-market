import type { Prisma } from '@prisma/client';
import { timingSafeEqual } from 'node:crypto';
import { adminSessionExpires, digest, newSecret } from '@/lib/auth-security';
import {
	assertMfaKey,
	makeRecoveryCodes,
	makeTotp,
	openTotp,
	recoveryDigest,
	sealTotp,
	verifyTotp,
} from '@/lib/admin-totp';
import { prisma } from '@/lib/prisma';
import { LoginStep, verifyLoginCode } from './loginCode';
import type { verifyPassword } from './loginPassword';

type Account = NonNullable<Awaited<ReturnType<typeof verifyPassword>>>;
type Challenge = {
	totp?: string;
	enrollmentToken?: string;
	resend?: 'yes';
	remember?: 'yes';
};
type Proof = { loginCode: string } | { recoveryCode: string };

function equalHash(a: string, b: string) {
	return (
		a.length === 64 &&
		b.length === 64 &&
		timingSafeEqual(Buffer.from(a, 'ascii'), Buffer.from(b, 'ascii'))
	);
}

function tokenHash(user: Account, token: string) {
	return digest(
		JSON.stringify(['admin-setup', user.id, user.password, token]),
	);
}

// Sérialiser la confirmation et la création de session avec les changements de rôle
// et de mot de passe. Ne jamais valider à partir d'une lecture antérieure au verrou.
async function currentFactor(tx: Prisma.TransactionClient, user: Account) {
	await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${user.id} FOR UPDATE`;
	const valid = await tx.user.findUnique({
		where: {
			id: user.id,
			email: user.email,
			isAdmin: true,
			emailVerified: { not: null },
			password: user.password,
		},
		select: { id: true },
	});
	if (!valid) throw new LoginStep('setup_expired');
	return tx.adminMfa.findUnique({ where: { userId: user.id } });
}

// Cette étape ne donne aucun droit. Le secret actif reste utilisable tant
// que l'association du téléphone de remplacement n'a pas été confirmée.
export async function beginAdminEnrollment(user: Account, proof: Proof) {
	if (!user.isAdmin || !user.emailVerified)
		throw new LoginStep('setup_expired');
	assertMfaKey();
	const userId = user.id;
	const recovery =
		'recoveryCode' in proof
			? recoveryDigest(userId, proof.recoveryCode)
			: null;
	if ('loginCode' in proof) {
		if (
			await prisma.adminMfa.findUnique({
				where: { userId },
				select: { userId: true },
			})
		)
			throw new LoginStep('setup_expired');
		await verifyLoginCode(user, proof.loginCode);
	}
	const token = newSecret();
	const { secret, uri } = makeTotp(user.email);
	const recoveryCodes = makeRecoveryCodes();
	const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
	await prisma.$transaction(async tx => {
		const active = await currentFactor(tx, user);
		if (recovery) {
			if (!active?.recoveryHashes.some(hash => equalHash(hash, recovery)))
				throw new LoginStep('recovery_failed');
		} else if (active) {
			throw new LoginStep('setup_expired');
		}
		const data = {
			sealed: sealTotp(userId, secret),
			recoveryHashes: recoveryCodes.map(code =>
				recoveryDigest(userId, code),
			),
			replaces: active ? digest(active.sealed) : null,
			attempts: 0,
			tokenHash: tokenHash(user, token),
			expiresAt,
		};
		await tx.adminEnrollment.upsert({
			where: { userId },
			create: { userId, ...data },
			update: data,
		});
	});
	return { token, secret, uri, recoveryCodes, expiresAt };
}

async function startAdminLogin(user: Account, resend: boolean): Promise<never> {
	const active = await prisma.adminMfa.findUnique({
		where: { userId: user.id },
		select: { userId: true },
	});
	if (active) throw new LoginStep('mfa_required');
	try {
		await verifyLoginCode(user, undefined, resend);
	} catch (error) {
		if (error instanceof LoginStep) {
			if (error.code === 'check_email') throw new LoginStep('setup_email');
			if (error.code === 'code_recent') throw new LoginStep('setup_recent');
		}
		throw error;
	}
	throw new LoginStep('mfa_unavailable');
}

async function finishAdminLogin(
	user: Account,
	code: string,
	remember: boolean,
	token?: string,
) {
	const userId = user.id;
	const sid = newSecret();
	const result = await prisma.$transaction(async tx => {
		const active = await currentFactor(tx, user);
		if (token) {
			const pending = await tx.adminEnrollment.findUnique({
				where: { userId },
			});
			if (
				!pending ||
				pending.attempts >= 5 ||
				pending.expiresAt.getTime() <= Date.now() ||
				!equalHash(pending.tokenHash, tokenHash(user, token)) ||
				pending.replaces !== (active ? digest(active.sealed) : null)
			)
				return 'setup_expired';
			const step = verifyTotp(openTotp(userId, pending.sealed), code, -1);
			if (step === null) {
				// Renvoyer le résultat avant de lever l'erreur afin de conserver le compteur.
				await tx.adminEnrollment.update({
					where: { userId },
					data: { attempts: { increment: 1 } },
				});
				return pending.attempts >= 4 ? 'setup_expired' : 'mfa_failed';
			}
			const data = {
				sealed: pending.sealed,
				lastStep: step,
				recoveryHashes: pending.recoveryHashes,
				enabledAt: new Date(),
			};
			// Remplacer tous les codes, y compris celui utilisé, dans la même transaction.
			await tx.adminMfa.upsert({
				where: { userId },
				create: { userId, ...data },
				update: data,
			});
			await tx.adminEnrollment.delete({ where: { userId } });
			await tx.loginCode.deleteMany({ where: { userId } });
			await tx.verificationToken.deleteMany({
				where: { identifier: userId },
			});
			await tx.session.deleteMany({ where: { userId } });
		} else {
			if (!active) return 'setup_expired';
			const step = verifyTotp(
				openTotp(userId, active.sealed),
				code,
				active.lastStep,
			);
			if (step === null) return 'mfa_failed';
			const claimed = await tx.adminMfa.updateMany({
				where: { userId, lastStep: { lt: step }, sealed: active.sealed },
				data: { lastStep: step },
			});
			if (claimed.count !== 1) return 'mfa_failed';
			await tx.session.deleteMany({
				where: { userId, expires: { lte: new Date() } },
			});
		}
		await tx.authAttempt.deleteMany({ where: { userId, scope: 'login' } });
		await tx.session.create({
			data: {
				userId,
				sessionToken: digest(sid),
				expires: adminSessionExpires(remember),
			},
		});
		return 'accepted';
	});
	if (result !== 'accepted') throw new LoginStep(result);
	return { id: userId, sid, rememberedAdmin: remember };
}

export async function authorizeAdmin(user: Account, input: Challenge) {
	try {
		assertMfaKey();
		if (!user.isAdmin || !user.emailVerified)
			throw new LoginStep('mfa_failed');
		if (!input.totp)
			return await startAdminLogin(user, input.resend === 'yes');
		return await finishAdminLogin(
			user,
			input.totp,
			input.remember === 'yes',
			input.enrollmentToken,
		);
	} catch (error) {
		if (error instanceof LoginStep) throw error;
		throw new LoginStep('mfa_unavailable');
	}
}

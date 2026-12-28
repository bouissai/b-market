import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { CredentialsSignin } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { sendLoginCode } from '@/lib/email';

const lifetime = 10 * 60 * 1000;
const cooldown = 60 * 1000;
const maxAttempts = 5;

type Account = { id: string; email: string; password: string };

// Le navigateur reçoit uniquement cette indication. Aucune adresse,
// aucun code, aucun jeton ne doivent figurer dans l’URL d’Auth.js.
export class LoginStep extends CredentialsSignin {
	constructor(
		public code:
			| 'check_email'
			| 'code_failed'
			| 'code_locked'
			| 'code_unavailable'
			| 'code_recent'
			| 'setup_email'
			| 'setup_recent'
			| 'mfa_required'
			| 'mfa_failed'
			| 'mfa_unavailable'
			| 'setup_expired'
			| 'recovery_failed',
	) {
		super();
	}
}

function fingerprint(user: Account, code: string, expiresAt: Date) {
	const key = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
	if (!key) throw new Error('Authentification indisponible.');
	return createHmac('sha256', key)
		.update(
			JSON.stringify([
				'login',
				user.id,
				user.password,
				expiresAt.getTime(),
				code,
			]),
		)
		.digest('hex');
}

// Seul un mot de passe déjà vérifié permet d’arriver ici. Le code est
// rattaché au compte et au mot de passe, distinct du lien de réinitialisation.
export async function verifyLoginCode(
	user: Account,
	input?: string,
	resend = false,
) {
	const userId = user.id;
	const now = new Date();
	if (input) {
		const accepted = await prisma.$transaction(async tx => {
			// Le compteur atomique verrouille la ligne, y compris si plusieurs
			// onglets soumettent le même code au même instant.
			const claim = await tx.loginCode.updateMany({
				where: {
					userId,
					expiresAt: { gt: now },
					attempts: { lt: maxAttempts },
				},
				data: { attempts: { increment: 1 } },
			});
			const row = await tx.loginCode.findUnique({
				where: { userId },
			});
			if (!row || row.expiresAt <= now) return 'code_failed';
			if (!claim.count) return 'code_locked';
			if (
				!timingSafeEqual(
					Buffer.from(row.digest, 'hex'),
					Buffer.from(fingerprint(user, input, row.expiresAt), 'hex'),
				)
			)
				return row.attempts >= maxAttempts ? 'code_locked' : 'code_failed';
			await tx.loginCode.delete({ where: { userId } });
			return 'accepted';
		});
		if (accepted !== 'accepted') throw new LoginStep(accepted);
		return;
	}

	const code = randomInt(100_000_000).toString().padStart(8, '0');
	const expiresAt = new Date(now.getTime() + lifetime);
	const digest = fingerprint(user, code, expiresAt);
	// Un seul envoi par minute et par compte, y compris entre serveurs.
	// Un renvoi ne remet pas à zéro le compteur d’essais.
	const claimed = await prisma.$transaction(async tx => {
		await tx.loginCode.deleteMany({ where: { expiresAt: { lte: now } } });
		const created = await tx.loginCode.createMany({
			data: [{ userId, digest, expiresAt }],
			skipDuplicates: true,
		});
		if (created.count) return true;
		if (resend) {
			const renewed = await tx.loginCode.updateMany({
				where: {
					userId,
					attempts: { lt: maxAttempts },
					expiresAt: { lte: new Date(expiresAt.getTime() - cooldown) },
				},
				data: { digest, expiresAt },
			});
			if (renewed.count) return true;
		}
		const active = await tx.loginCode.findUnique({
			where: { userId },
			select: { attempts: true },
		});
		if (active && active.attempts >= maxAttempts)
			throw new LoginStep('code_locked');
		return false;
	});
	if (!claimed) throw new LoginStep(resend ? 'code_recent' : 'check_email');
	try {
		await sendLoginCode(user.email, code);
	} catch {
		await prisma.loginCode.deleteMany({ where: { userId, digest } });
		throw new LoginStep('code_unavailable');
	}
	throw new LoginStep('check_email');
}

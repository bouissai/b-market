import {
	createCipheriv,
	createDecipheriv,
	createHash,
	randomBytes,
} from 'node:crypto';
import { Secret, TOTP } from 'otpauth';

const options = {
	issuer: 'B Market',
	algorithm: 'SHA1',
	digits: 6,
	period: 30,
};
const base32 = /^[A-Z2-7]{32}$/;
const version = 'v1';
const nonceBytes = 12;
const tagBytes = 16;

export function makeTotp(email: string): { secret: string; uri: string } {
	const secret = new Secret({ size: 20 });
	const totp = new TOTP({ ...options, label: email, secret });
	return { secret: secret.base32, uri: totp.toString() };
}

// Le service doit enregistrer le pas accepté avec une mise à jour conditionnelle
// sur le dernier pas lu, pour qu’une seule connexion concurrente aboutisse.
export function verifyTotp(
	secret: string,
	code: string,
	lastStep: number,
	now = Date.now(),
): number | null {
	if (
		!base32.test(secret) ||
		!/^\d{6}$/.test(code) ||
		!Number.isSafeInteger(lastStep) ||
		lastStep < -1 ||
		!Number.isSafeInteger(now) ||
		now < 0
	)
		return null;

	const totp = new TOTP({ ...options, secret });
	const delta = totp.validate({
		token: code,
		timestamp: now,
		window: 1,
		afterCounter: lastStep,
	});
	if (delta === null) return null;
	const step = totp.counter({ timestamp: now }) + delta;
	return step > lastStep ? step : null;
}

function readKey() {
	const key = process.env.ADMIN_MFA_KEY;
	if (!key || !/^[0-9a-f]{64}$/i.test(key))
		throw new Error('Clé MFA absente ou invalide.');
	return Buffer.from(key, 'hex');
}

export function assertMfaKey(): void {
	readKey();
}

function context(userId: string) {
	if (!userId) throw new Error('Compte MFA requis.');
	return Buffer.from(JSON.stringify(['bmarket.admin.totp', version, userId]));
}

export function sealTotp(userId: string, secret: string): string {
	if (!base32.test(secret)) throw new Error('Secret MFA invalide.');
	const nonce = randomBytes(nonceBytes);
	const cipher = createCipheriv('aes-256-gcm', readKey(), nonce, {
		authTagLength: tagBytes,
	});
	cipher.setAAD(context(userId));
	const data = Buffer.concat([
		nonce,
		cipher.update(secret, 'ascii'),
		cipher.final(),
		cipher.getAuthTag(),
	]);
	return version + '.' + data.toString('base64url');
}

export function openTotp(userId: string, sealed: string): string {
	const key = readKey();
	// v1 contient 12 octets de nonce, 32 de texte chiffré et 16 de tag.
	if (!/^v1\.[A-Za-z0-9_-]{80}$/.test(sealed))
		throw new Error('Secret MFA invalide.');
	const data = Buffer.from(sealed.slice(version.length + 1), 'base64url');
	const nonce = data.subarray(0, nonceBytes);
	const decipher = createDecipheriv('aes-256-gcm', key, nonce, {
		authTagLength: tagBytes,
	});
	decipher.setAAD(context(userId));
	decipher.setAuthTag(data.subarray(-tagBytes));
	try {
		const plain = decipher.update(data.subarray(nonceBytes, -tagBytes));
		return Buffer.concat([plain, decipher.final()]).toString('ascii');
	} catch {
		throw new Error('Secret MFA invalide.');
	}
}

export function makeRecoveryCodes(): string[] {
	const codes = new Set<string>();
	while (codes.size < 8) {
		const hex = randomBytes(10).toString('hex').toUpperCase();
		codes.add(hex.match(/.{5}/g)!.join('-'));
	}
	return [...codes];
}

export function recoveryDigest(userId: string, code: string): string {
	const normalized = code.replace(/[\s-]/g, '').toUpperCase();
	return createHash('sha256')
		.update(JSON.stringify(['bmarket.admin.recovery', userId, normalized]))
		.digest('hex');
}

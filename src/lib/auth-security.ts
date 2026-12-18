import { createHash, randomBytes } from 'node:crypto';

// Une empreinte suffit en base pour vérifier ces secrets aléatoires de 256 bits.
export function newSecret() {
	return randomBytes(32).toString('base64url');
}

export function digest(value: string) {
	return createHash('sha256').update(value).digest('hex');
}

export const customerSessionSeconds = 7 * 24 * 60 * 60;
export const adminSessionSeconds = 8 * 60 * 60;

export const publicAccount = {
	id: true,
	firstname: true,
	lastname: true,
	email: true,
	phone: true,
} as const;

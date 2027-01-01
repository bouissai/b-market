import { createHash, randomBytes } from 'node:crypto';
import { accountPhone, rememberedSessionDays } from '../types/user';

// Une empreinte suffit en base pour vérifier ces secrets aléatoires de 256 bits.
export function newSecret() {
	return randomBytes(32).toString('base64url');
}

export function digest(value: string) {
	return createHash('sha256').update(value).digest('hex');
}

export const customerSessionSeconds = 7 * 24 * 60 * 60;
export const adminSessionSeconds = 8 * 60 * 60;
export const rememberedAdminSeconds = rememberedSessionDays * 24 * 60 * 60;

export function adminSessionExpires(remember: boolean, start = Date.now()) {
	const duration = remember ? rememberedAdminSeconds : adminSessionSeconds;
	return new Date(start + duration * 1000);
}

// Auth.js renouvelle le cookie à la lecture. Le plafond administrateur
// reste fixé à la connexion, même après une réouverture du navigateur.
export function adminSessionDeadline(
	session: { createdAt: Date; expires: Date },
	rememberedAdmin: unknown,
) {
	const limit = adminSessionExpires(
		rememberedAdmin === true,
		session.createdAt.getTime(),
	);
	return session.expires < limit ? session.expires : limit;
}

export const publicAccount = {
	id: true,
	firstname: true,
	lastname: true,
	email: true,
	phone: true,
} as const;

export const adminAccount = {
	...publicAccount,
	isAdmin: true,
	canReserve: true,
	emailVerified: true,
	createdAt: true,
	updatedAt: true,
} as const;

interface Contact {
	firstname: string;
	lastname: string;
	phone?: string | null;
}

// L’autorisation s’applique aux coordonnées que le commerçant a vérifiées.
export function contactChanged(before: Contact, after: Contact) {
	return (
		before.firstname !== after.firstname ||
		before.lastname !== after.lastname ||
		accountPhone(before.phone) !== accountPhone(after.phone)
	);
}

import { z } from 'zod';

export interface User extends UserPut {
	createdAt: Date | string;
	updatedAt: Date | string;
	emailVerified: Date | string | null;
	isAdmin: boolean;
	canReserve: boolean;
}

export interface UserPut {
	id: string;
	firstname: string;
	lastname: string;
	email: string;
	phone?: string | null;
}

export interface UserPost {
	firstname: string;
	lastname: string;
	email: string;
	phone?: string | null;
}

// Les anciens comptes français peuvent conserver un numéro au format national.
export function accountPhone(value?: string | null) {
	const compact = value?.replace(/[.\s()-]/g, '') ?? '';
	return compact.replace(/^0([1-9]\d{8})$/, '+33$1');
}

const personName = z
	.string()
	.trim()
	.min(1, 'Champ requis.')
	.max(80, '80 caractères maximum.')
	.regex(/^[\p{L}\p{M}][\p{L}\p{M} .’'‑-]*$/u, 'Nom invalide.');

const email = z
	.string()
	.trim()
	.email('Adresse e-mail invalide.')
	.max(254)
	.toLowerCase();

export const profileSchema = z
	.object({
		firstname: personName,
		lastname: personName,
		phone: z
			.string()
			.trim()
			.regex(/^(?:\+?[0-9]{9,15})?$/, 'Numéro de téléphone invalide.')
			.nullish(),
	})
	.strict();

export const registrationSchema = profileSchema.extend({ email });
export const reservationAccessSchema = z
	.object({ canReserve: z.boolean(), expectedVersion: z.iso.datetime() })
	.strict();
export const signUpSchema = registrationSchema
	.extend({ confirmEmail: email })
	.refine(data => data.email === data.confirmEmail, {
		message: 'Les adresses e-mail ne correspondent pas.',
		path: ['confirmEmail'],
	});

export const rememberedSessionDays = 7;

export const signInSchema = z.object({
	email,
	// Les anciens comptes ont pu choisir des mots de passe plus courts.
	password: z
		.string()
		.min(1, 'Saisissez votre mot de passe.')
		.max(1024)
		.refine(value => !value.includes('\0')),
	loginCode: z
		.string()
		.regex(/^\d{8}$/)
		.optional(),
	resend: z.literal('yes').optional(),
	remember: z.literal('yes').optional(),
	totp: z
		.string()
		.regex(/^\d{6}$/)
		.optional(),
	enrollmentToken: z
		.string()
		.regex(/^[A-Za-z0-9_-]{43}$/)
		.optional(),
});

export const resetRequestSchema = z.object({ email }).strict();

export const passwordMinimum = 15;
export const passwordHint = `Choisissez un mot de passe d’au moins ${passwordMinimum} caractères.`;

function isShortPassword(value: string) {
	return Array.from(value).length < passwordMinimum;
}

export function needsLoginCode(password: string, isAdmin: boolean) {
	return isAdmin || isShortPassword(password);
}

export const newPasswordSchema = z
	.string()
	.refine(value => !isShortPassword(value), passwordHint)
	.refine(
		value => !value.includes('\0') && value.trim().length > 0,
		'Choisissez un mot de passe valide.',
	)
	.refine(
		value => new TextEncoder().encode(value).length <= 72,
		'Le mot de passe dépasse 72 octets. Certains caractères occupent plusieurs octets.',
	);

export const verificationSchema = z
	.object({
		token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
		password: newPasswordSchema,
	})
	.strict();

export const passwordChangeSchema = z
	.object({
		currentPassword: signInSchema.shape.password,
		password: newPasswordSchema,
	})
	.strict();

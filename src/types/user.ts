import { orderDTO } from './order';
import { z } from 'zod';

export interface User {
	id: string;
	firstname: string;
	lastname: string;
	email: string;
	phone?: string | null;
	createdAt: Date;
	orders?: orderDTO[];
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

export interface UserDelete {
	id: string;
	firstname: string;
	lastname: string;
	email: string;
	phone?: string | null;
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
export const signUpSchema = registrationSchema
	.extend({ confirmEmail: email })
	.refine(data => data.email === data.confirmEmail, {
		message: 'Les adresses e-mail ne correspondent pas.',
		path: ['confirmEmail'],
	});

export const signInSchema = z.object({
	email,
	// Les anciens comptes ont pu choisir des mots de passe plus courts.
	password: z.string().min(1, 'Saisissez votre mot de passe.').max(1024),
});

export const resetRequestSchema = z.object({ email }).strict();

const newPassword = z
	.string()
	.min(15, 'Choisissez un mot de passe d’au moins 15 caractères.')
	.refine(
		value => new TextEncoder().encode(value).length <= 72,
		'Le mot de passe dépasse 72 octets. Certains caractères occupent plusieurs octets.',
	);

export const verificationSchema = z
	.object({
		token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
		password: newPassword,
	})
	.strict();

export const passwordChangeSchema = z
	.object({
		currentPassword: signInSchema.shape.password,
		password: newPassword,
	})
	.strict();

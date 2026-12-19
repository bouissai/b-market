import { hash } from 'bcryptjs';
import type { z } from 'zod';
import {
	adminAccount,
	contactChanged,
	digest,
	newSecret,
	publicAccount,
} from '@/lib/auth-security';
import { sendVerificationEmail } from '@/lib/email';
import { prisma } from '@/lib/prisma';
import type { profileSchema, registrationSchema } from '@/types/user';
import { needsLoginCode } from '@/types/user';

export function findAccount(email: string) {
	return prisma.user.findFirst({
		where: { email: { equals: email, mode: 'insensitive' } },
		select: { ...publicAccount, emailVerified: true },
	});
}

export function getAllUsers() {
	return prisma.user.findMany({
		select: adminAccount,
		orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
	});
}

export async function updateContact(
	id: string,
	data: z.infer<typeof profileSchema>,
	editor: 'owner' | 'admin',
) {
	const previous = await prisma.user.findUnique({
		where: editor === 'owner' ? { id } : { id, isAdmin: false },
		select: {
			firstname: true,
			lastname: true,
			phone: true,
			canReserve: true,
			updatedAt: true,
		},
	});
	if (!previous)
		return { status: 404, message: 'Compte introuvable ou protégé.' };
	if (!contactChanged(previous, data))
		return { status: 200, message: 'Coordonnées inchangées.' };

	const result = await prisma.user.updateMany({
		where: {
			id,
			updatedAt: previous.updatedAt,
			isAdmin: editor === 'admin' ? false : undefined,
		},
		data: {
			...data,
			phone: data.phone || null,
			canReserve: false,
			updatedAt: new Date(
				Math.max(Date.now(), previous.updatedAt.getTime() + 1),
			),
		},
	});
	if (!result.count)
		return {
			status: 409,
			message: 'Le compte a changé. Actualisez la page.',
		};
	return {
		status: 200,
		message: previous.canReserve
			? 'Coordonnées enregistrées. La boutique doit à nouveau autoriser les réservations en ligne.'
			: 'Coordonnées mises à jour.',
	};
}

export async function createAccount(data: z.infer<typeof registrationSchema>) {
	return prisma.user.create({
		data: {
			...data,
			phone: data.phone || null,
			// Le destinataire choisira lui-même son mot de passe après
			// vérification du lien. Aucune connexion possible entre-temps.
			password: await hash(newSecret(), 12),
			cart: { create: {} },
		},
		select: { ...publicAccount, createdAt: true },
	});
}

type Recipient = {
	id: string;
	email: string;
	firstname: string;
	lastname: string;
};
const DAY_MS = 24 * 60 * 60 * 1000;

export async function sendAccountLink(user: Recipient) {
	const identifier = user.id;
	const expires = new Date(Date.now() + DAY_MS);
	const recent = await prisma.verificationToken.findFirst({
		where: {
			identifier,
			expires: { gt: new Date(expires.getTime() - 60000) },
		},
		select: { identifier: true },
	});
	if (recent) return;

	const token = newSecret();
	const stored = { identifier, token: digest(token) };
	await prisma.$transaction([
		prisma.verificationToken.deleteMany({
			where: { expires: { lte: new Date() } },
		}),
		prisma.verificationToken.create({ data: { ...stored, expires } }),
	]);
	try {
		const result = await sendVerificationEmail({
			email: user.email,
			firstname: user.firstname,
			lastname: user.lastname,
			token,
		});
		if (!result.success) throw new Error('Envoi impossible');
	} catch {
		await prisma.verificationToken.deleteMany({ where: stored });
		console.error('Échec de l’envoi du lien d’accès au compte.');
	}
}

export async function activatePassword(rawToken: string, password: string) {
	const token = digest(rawToken);
	const link = await prisma.verificationToken.findFirst({
		where: { token, expires: { gt: new Date() } },
		select: { identifier: true },
	});
	if (!link) return false;

	const { identifier } = link;
	const short = needsLoginCode(password);
	if (short) {
		const account = await prisma.user.findUnique({
			where: { id: identifier },
			select: { isAdmin: true },
		});
		if (!account) return false;
		// Un échec de longueur ne consomme pas le lien d’activation.
		if (account.isAdmin) return 'admin-minimum' as const;
	}
	const passwordHash = await hash(password, 12);
	return prisma.$transaction(async tx => {
		const used = await tx.verificationToken.deleteMany({
			where: { token, identifier, expires: { gt: new Date() } },
		});
		if (used.count !== 1) return false;

		await tx.user.update({
			where: { id: identifier, isAdmin: short ? false : undefined },
			data: {
				password: passwordHash,
				emailVerified: new Date(),
				sessions: { deleteMany: {} },
			},
			select: { id: true },
		});
		await tx.verificationToken.deleteMany({ where: { identifier } });
		await tx.loginCode.deleteMany({ where: { userId: identifier } });
		return true;
	});
}

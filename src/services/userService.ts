import { hash } from 'bcryptjs';
import type { z } from 'zod';
import { digest, newSecret, publicAccount } from '@/lib/auth-security';
import { sendVerificationEmail } from '@/lib/email';
import { prisma } from '@/lib/prisma';
import type { registrationSchema } from '@/types/user';

export function findAccount(email: string) {
	return prisma.user.findFirst({
		where: { email: { equals: email, mode: 'insensitive' } },
		select: { ...publicAccount, emailVerified: true },
	});
}

export function getAllUsers() {
	return prisma.user.findMany({
		select: { ...publicAccount, createdAt: true },
	});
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

	const passwordHash = await hash(password, 12);
	const { identifier } = link;
	return prisma.$transaction(async tx => {
		const used = await tx.verificationToken.deleteMany({
			where: { token, identifier, expires: { gt: new Date() } },
		});
		if (used.count !== 1) return false;

		await tx.user.update({
			where: { id: identifier },
			data: {
				password: passwordHash,
				emailVerified: new Date(),
				sessions: { deleteMany: {} },
			},
			select: { id: true },
		});
		await tx.verificationToken.deleteMany({ where: { identifier } });
		return true;
	});
}

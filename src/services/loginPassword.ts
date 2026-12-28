import { compare } from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { reserveAuthAttempt } from '@/services/authAttempts';
// Même travail bcrypt pour une adresse inconnue. Ce hash ne donne accès à aucun compte.
const invalidHash =
	'$2b$12$DdQNGvdMPEqMxDXSZ.11Hu5CfybBqMDdTApPScYCkkGfRYpYt3/4i';

export async function verifyPassword(email: string, password: string) {
	const user = await prisma.user.findFirst({
		where: { email: { equals: email, mode: 'insensitive' } },
		select: {
			id: true,
			email: true,
			emailVerified: true,
			isAdmin: true,
			password: true,
		},
	});
	const allowed = user && (await reserveAuthAttempt(user.id, 'login'));
	const matches = await compare(
		password,
		(allowed && user.password) || invalidHash,
	);
	if (
		!allowed ||
		!matches ||
		!user?.emailVerified ||
		user.email.toLowerCase() !== email
	)
		return null;
	return user;
}

import { compare, hash } from 'bcryptjs';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { updateContact } from '@/services/userService';
import {
	adminPasswordHint,
	needsLoginCode,
	passwordChangeSchema,
	profileSchema,
} from '@/types/user';

export async function PATCH(request: Request) {
	const session = await auth();
	if (!session?.user) {
		return NextResponse.json(
			{ message: 'Veuillez vous reconnecter.' },
			{ status: 401 },
		);
	}
	const id = session.user.id;
	const body: unknown = await request.json().catch(() => null);
	const profile = profileSchema.safeParse(body);
	const change = passwordChangeSchema.safeParse(body);

	try {
		if (profile.success) {
			const { message, status } = await updateContact(
				id,
				profile.data,
				'owner',
			);
			return NextResponse.json({ message }, { status });
		}
		if (!change.success) {
			return NextResponse.json(
				{ message: 'Données invalides.' },
				{ status: 400 },
			);
		}

		const current = await prisma.user.findUnique({
			where: { id },
			select: { password: true },
		});
		if (
			!current ||
			!(await compare(change.data.currentPassword, current.password))
		) {
			return NextResponse.json(
				{ message: 'Mot de passe actuel incorrect.' },
				{ status: 403 },
			);
		}
		const short = needsLoginCode(change.data.password);
		if (short && session.user.isAdmin)
			return NextResponse.json(
				{ message: adminPasswordHint },
				{ status: 400 },
			);
		const password = await hash(change.data.password, 12);
		await prisma.$transaction([
			prisma.user.update({
				where: {
					id,
					password: current.password,
					isAdmin: short ? false : undefined,
				},
				data: { password, sessions: { deleteMany: {} } },
				select: { id: true },
			}),
			prisma.verificationToken.deleteMany({ where: { identifier: id } }),
			prisma.loginCode.deleteMany({ where: { userId: id } }),
		]);
		return NextResponse.json({
			message: 'Mot de passe modifié. Veuillez vous reconnecter.',
		});
	} catch {
		return NextResponse.json(
			{ message: 'Mise à jour impossible pour le moment.' },
			{ status: 503 },
		);
	}
}

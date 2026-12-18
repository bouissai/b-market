import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-guards';
import { adminAccount } from '@/lib/auth-security';
import { updateContact } from '@/services/userService';
import { profileSchema, reservationAccessSchema } from '@/types/user';

type Context = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, { params }: Context) {
	const adminCheck = await requireAdmin();
	if (adminCheck instanceof NextResponse) return adminCheck;
	const { id } = await params;
	try {
		const deleted = await prisma.$transaction(async tx => {
			const result = await tx.user.deleteMany({
				where: { id, isAdmin: false, orders: { none: {} } },
			});
			if (result.count) {
				await tx.verificationToken.deleteMany({
					where: { identifier: id },
				});
			}
			return result.count;
		});
		if (!deleted) {
			return NextResponse.json(
				{
					message:
						'Compte introuvable, administrateur ou associé à des commandes.',
				},
				{ status: 409 },
			);
		}
		return NextResponse.json({ message: 'Compte supprimé.' });
	} catch {
		return NextResponse.json(
			{ message: 'Suppression impossible.' },
			{ status: 500 },
		);
	}
}

export async function PUT(request: Request, { params }: Context) {
	const adminCheck = await requireAdmin();
	if (adminCheck instanceof NextResponse) return adminCheck;
	const { id } = await params;
	const input = profileSchema.safeParse(
		await request.json().catch(() => null),
	);
	if (!input.success) {
		return NextResponse.json(
			{ message: 'Coordonnées invalides.' },
			{ status: 400 },
		);
	}
	try {
		const { message, status } = await updateContact(id, input.data, 'admin');
		return NextResponse.json({ message }, { status });
	} catch {
		return NextResponse.json(
			{ message: 'Enregistrement impossible.' },
			{ status: 500 },
		);
	}
}

export async function PATCH(request: Request, { params }: Context) {
	const adminCheck = await requireAdmin();
	if (adminCheck instanceof NextResponse) return adminCheck;
	const { id } = await params;
	const input = reservationAccessSchema.safeParse(
		await request.json().catch(() => null),
	);
	if (!input.success) {
		return NextResponse.json(
			{ message: 'Autorisation invalide.' },
			{ status: 400 },
		);
	}
	const { canReserve, expectedVersion } = input.data;
	try {
		// Une ancienne fiche ne doit pas valider une identité modifiée entre-temps.
		const [updated] = await prisma.user.updateManyAndReturn({
			where: {
				id,
				isAdmin: id === adminCheck.user.id ? undefined : false,
				updatedAt: new Date(expectedVersion),
				emailVerified: canReserve ? { not: null } : undefined,
			},
			data: {
				canReserve,
				updatedAt: new Date(
					Math.max(Date.now(), Date.parse(expectedVersion) + 1),
				),
			},
			select: adminAccount,
		});
		if (!updated) {
			return NextResponse.json(
				{
					message:
						'Compte modifié, protégé ou en attente de vérification. Actualisez la page.',
				},
				{ status: 409 },
			);
		}
		return NextResponse.json(updated);
	} catch {
		return NextResponse.json(
			{
				message:
					'Autorisation indisponible. Vérifiez la fiche avant de réessayer.',
			},
			{ status: 503 },
		);
	}
}

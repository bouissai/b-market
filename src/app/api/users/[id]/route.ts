import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-guards';
import { profileSchema } from '@/types/user';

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
		const updated = await prisma.user.updateMany({
			where: { id, isAdmin: false },
			data: { ...input.data, phone: input.data.phone || null },
		});
		if (!updated.count) {
			return NextResponse.json(
				{ message: 'Compte introuvable ou protégé.' },
				{ status: 404 },
			);
		}
		return NextResponse.json({ message: 'Coordonnées enregistrées.' });
	} catch {
		return NextResponse.json(
			{ message: 'Enregistrement impossible.' },
			{ status: 500 },
		);
	}
}

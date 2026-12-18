import { requireAdmin } from '@/lib/auth-guards';
import { prisma } from '@/lib/prisma';
import { validPromo } from '@/lib/reservation';
import { NextResponse } from 'next/server';

export async function GET() {
	const session = await requireAdmin();
	if (session instanceof NextResponse) return session;
	try {
		const promos = await prisma.promoCode.findMany({
			where: { active: true },
		});
		const now = new Date();
		return NextResponse.json(
			promos
				.filter(promo => validPromo(promo, now))
				.map(({ id, code, discount }) => ({ id, code, discount })),
		);
	} catch {
		return NextResponse.json(
			{ message: 'Codes promo indisponibles.' },
			{ status: 503 },
		);
	}
}

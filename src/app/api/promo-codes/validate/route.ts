import { auth } from '@/lib/auth';
import { promoInput } from '@/lib/reservation';
import { validatePromoCode } from '@/services/promoCodeService';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
	const session = await auth();
	if (!session?.user?.id)
		return NextResponse.json(
			{ message: 'Connexion requise.' },
			{ status: 401 },
		);
	const parsed = promoInput.safeParse(await request.json().catch(() => null));
	try {
		const promo =
			parsed.success && (await validatePromoCode(parsed.data.code));
		if (!promo)
			return NextResponse.json(
				{ message: 'Code promo non valable.' },
				{ status: 400 },
			);
		return NextResponse.json({ code: promo.code, discount: promo.discount });
	} catch {
		return NextResponse.json(
			{ message: 'Vérification indisponible.' },
			{ status: 503 },
		);
	}
}

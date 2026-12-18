import { prisma } from '@/lib/prisma';
import { validPromo } from '@/lib/reservation';
import type { PromoCodeGetDTO } from '@/types/promo-code';

export async function validatePromoCode(
	code: string,
): Promise<PromoCodeGetDTO | null> {
	const promo = await prisma.promoCode.findUnique({ where: { code } });
	if (!promo || !validPromo(promo, new Date())) return null;
	return { id: promo.id, code: promo.code, discount: promo.discount };
}

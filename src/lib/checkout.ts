import type { CartItem } from '@/types/cart';
import { unitChanged } from '@/lib/quantities';
import { totals } from '@/lib/reservation';

export type Promo = { code: string; discount: number };

// Le panier reste accessible dans l’en-tête du site pendant les trois étapes.
// Relire la sélection si une quantité, un tarif, une unité ou le code promo a changé.
export function checkoutSummary(cartItems: CartItem[], promo: Promo | null) {
	const lines = cartItems.filter(
		item => !unitChanged(item.unitAtAdd, item.article.unit),
	);
	const review = lines.length !== cartItems.length;
	return {
		review,
		...totals(
			lines.map(({ article, quantity }) => ({
				price: article.price!,
				quantity,
			})),
			promo?.discount,
		),
		version: JSON.stringify([
			promo?.code,
			promo?.discount,
			cartItems
				.map(({ article, quantity, unitAtAdd }) => [
					article.id,
					article.name,
					article.unit,
					article.price,
					quantity,
					unitAtAdd,
				])
				.sort(([a], [b]) => String(a).localeCompare(String(b))),
		]),
	};
}

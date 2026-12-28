import { priceNotice } from '@/lib/shop-prices';
import { isByWeight } from '@/lib/quantities';
import type { CartItem } from '@/types/cart';

export function EstimateNotice({ items }: { items: CartItem[] }) {
	const conditions = items.some(item => isByWeight(item.article.unit))
		? 'Le total dépend du tarif du jour et de la pesée en boutique.'
		: 'Le tarif en boutique le jour du retrait s’applique.';
	return items.length
		? `${priceNotice(items.map(item => item.article))} ${conditions}`
		: conditions;
}

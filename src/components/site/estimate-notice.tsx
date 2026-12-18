import { isByWeight } from '@/lib/quantities';
import type { CartItem } from '@/types/cart';

export function EstimateNotice({ items }: { items: CartItem[] }) {
	return items.some(item => isByWeight(item.article.unit))
		? 'Prix TTC indicatifs. Le total dépend des tarifs du jour et de la pesée en boutique.'
		: 'Prix TTC indicatifs. Les tarifs en boutique le jour du retrait s’appliquent.';
}

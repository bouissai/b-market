import { priceNotice, pickupPrice } from '@/lib/shop-prices';
import type { CartItem } from '@/types/cart';

export function EstimateNotice({ items }: { items: CartItem[] }) {
	const articles = items.map(i => i.article);
	const conditions = pickupPrice(articles);
	return items.length ? `${priceNotice(articles)} ${conditions}` : conditions;
}

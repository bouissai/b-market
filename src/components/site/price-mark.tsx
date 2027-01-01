import { datedPrice, hasShopPrice, type PricedItem } from '@/lib/shop-prices';

export function PriceMark({ article }: { article: PricedItem }) {
	if (!hasShopPrice(article)) return null;
	return (
		<sup
			className="ml-0.5 text-sm leading-none font-bold text-accent"
			title={datedPrice(article)}
			aria-label={datedPrice(article)}>
			*
		</sup>
	);
}

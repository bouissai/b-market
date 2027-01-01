'use client';

import { useCartStore } from '@/store/useCartStore';
import { type ArticleGetDto } from '@/types/article';
import { Loader2, ShoppingBag } from 'lucide-react';
import { QuantityPicker } from '@/components/quantity-picker';
import {
	isByWeight,
	isWholeBird,
	linePrice,
	needsQuantityReview,
} from '@/lib/quantities';
import { formatPrice } from '@/lib/reservation';

export function AddToCart({ article }: { article: ArticleGetDto }) {
	const add = useCartStore(s => s.addCartItem);
	const update = useCartStore(s => s.updateQuantity);
	const busy = useCartStore(
		s => s.isLoading || s.loadingItems.has(article.id),
	);
	const line = useCartStore(s =>
		s.cartItems.find(i => i.article.id === article.id),
	);
	const count = line?.quantity;
	const whole = isWholeBird(article.name, article.unit);
	if (
		line &&
		needsQuantityReview({
			...line,
			unitAtAdd: line.unitAtAdd ?? line.article.unit,
			article,
		})
	)
		return (
			<button
				type="button"
				className="shop-button"
				disabled={busy}
				onClick={() =>
					update(article, !whole && isByWeight(article.unit) ? 0.25 : 1)
				}>
				Choisir{' '}
				{whole ? '1 kg' : isByWeight(article.unit) ? '250 g' : 'une unité'}
			</button>
		);
	const action = whole
		? 'Ajouter 1 kg'
		: isByWeight(article.unit)
			? 'Ajouter 250 g'
			: 'Ajouter';
	if (count)
		return (
			<div className="flex flex-col items-center gap-1 text-accent">
				<QuantityPicker
					name={article.name}
					unit={article.unit}
					quantity={count}
					busy={busy}
					onChange={q => update(article, q)}
					allowRemove
				/>
				<span
					data-nosnippet=""
					className="text-xs font-semibold"
					role="status">
					Estimation · {formatPrice(linePrice(article.price, count))}
				</span>
			</div>
		);
	return (
		<button
			type="button"
			className="shop-button !min-h-11 !px-4 !py-2 text-sm disabled:opacity-60"
			disabled={busy}
			onClick={() => (whole ? update(article, 1) : add(article))}
			aria-label={action + ' · ' + article.name + ' au panier'}>
			{busy ? (
				<Loader2 className="animate-spin" size={18} aria-hidden />
			) : (
				<ShoppingBag size={18} aria-hidden />
			)}
			{action}
		</button>
	);
}

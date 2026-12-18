'use client';

import { useCartStore } from '@/store/useCartStore';
import { type ArticleGetDto } from '@/types/article';
import { Check, Loader2, ShoppingBag } from 'lucide-react';

export function AddToCart({ article }: { article: ArticleGetDto }) {
	const add = useCartStore(s => s.addCartItem);
	const busy = useCartStore(
		s => s.isLoading || s.loadingItems.has(article.id),
	);
	const count = useCartStore(
		s => s.cartItems.find(i => i.article.id === article.id)?.quantity,
	);
	return (
		<button
			type="button"
			className="shop-button !min-h-11 !px-4 !py-2 text-sm disabled:opacity-60"
			disabled={busy}
			onClick={() => add(article)}
			aria-label={'Ajouter ' + article.name + ' au panier'}>
			{busy ? (
				<Loader2 className="animate-spin" size={18} aria-hidden />
			) : count ? (
				<Check size={18} aria-hidden />
			) : (
				<ShoppingBag size={18} aria-hidden />
			)}
			<span aria-live="polite">
				{count ? count + ' au panier' : 'Ajouter'}
			</span>
		</button>
	);
}

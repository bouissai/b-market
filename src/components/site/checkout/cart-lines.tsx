'use client';

import { Trash2 } from 'lucide-react';
import { ShopImage } from '@/components/site/shop-image';
import { hasShopPrice } from '@/lib/shop-prices';
import { PriceMark } from '@/components/site/price-mark';
import { QuantityPicker } from '@/components/quantity-picker';
import { imageUrl } from '@/lib/catalogue';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/reservation';
import {
	linePrice,
	isByWeight,
	needsQuantityReview,
	minimumQuantity,
	unitChanged,
	displayQuantity,
} from '@/lib/quantities';
import { useCartStore } from '@/store/useCartStore';

export function CartLines({ disabled = false }: { disabled?: boolean }) {
	const { cartItems, updateQuantity, loadingItems, removeFromCart } =
		useCartStore();
	return (
		<ul className="divide-y">
			{cartItems.map(({ article, quantity, unitAtAdd }) => {
				const busy = loadingItems.has(article.id!);
				const indicative = !hasShopPrice(article);
				if (needsQuantityReview({ article, quantity, unitAtAdd })) {
					const minimum = minimumQuantity(article.unit, article.name);
					return (
						<li key={article.id} className="space-y-3 py-5">
							<p className="font-bold">{article.name}</p>
							<p className="text-sm text-accent" role="alert">
								{unitChanged(unitAtAdd, article.unit)
									? 'L’unité de vente a changé.'
									: 'Prévoyez au moins 1 kg par volaille entière.'}{' '}
								Votre sélection de{' '}
								{displayQuantity(quantity, unitAtAdd ?? article.unit)}{' '}
								est en attente.{' '}
								{indicative ? 'Prix indicatif' : 'Prix TTC'} ·{' '}
								{formatPrice(article.price!)}
								<PriceMark article={article} /> / {article.unit}.
							</p>
							<div className="flex flex-wrap gap-2">
								<Button
									type="button"
									variant="accent"
									disabled={disabled || busy}
									onClick={() => updateQuantity(article, minimum)}>
									Choisir {displayQuantity(minimum, article.unit)} ·{' '}
									{formatPrice(linePrice(article.price!, minimum))}
								</Button>
								<Button
									type="button"
									variant="outline"
									aria-label={'Retirer ' + article.name + ' du panier'}
									disabled={disabled || busy}
									onClick={() => removeFromCart(article)}>
									Retirer
								</Button>
							</div>
							<p className="text-xs">
								Vous pourrez ensuite ajuster la quantité.
							</p>
						</li>
					);
				}
				return (
					<li
						key={article.id}
						className="grid grid-cols-[auto_1fr_auto] items-start gap-x-3 gap-y-2 py-3"
						aria-busy={busy}>
						<ShopImage
							src={imageUrl(article.image)}
							alt=""
							width={64}
							height={64}
							className="h-12 w-12 rounded-md object-cover min-[360px]:row-span-2 sm:h-16 sm:w-16"
						/>
						<div className="min-w-0">
							<p className="break-words font-medium">{article.name}</p>
							<p className="mt-1 text-sm text-muted-foreground">
								{indicative && (
									<span className="block">Prix indicatif</span>
								)}
								{formatPrice(article.price!)}
								<PriceMark article={article} /> /{' '}
								{isByWeight(article.unit) ? 'kg' : article.unit}
							</p>
						</div>
						<span className="shrink-0 whitespace-nowrap tabular-nums font-bold">
							{formatPrice(linePrice(article.price!, quantity))}
						</span>
						<div className="col-span-3 min-[360px]:col-span-2 flex items-center justify-between gap-2">
							<QuantityPicker
								name={article.name!}
								unit={article.unit}
								quantity={quantity}
								disabled={disabled}
								busy={busy}
								onChange={q => updateQuantity(article, q)}
							/>
							<Button
								type="button"
								variant="ghost"
								size="icon"
								aria-label={'Retirer ' + article.name + ' du panier'}
								disabled={disabled || busy}
								onClick={() => removeFromCart(article)}>
								<Trash2 />
							</Button>
						</div>
					</li>
				);
			})}
		</ul>
	);
}

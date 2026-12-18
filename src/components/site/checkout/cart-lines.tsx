'use client';

import { Loader2, Minus, Plus, Trash2 } from 'lucide-react';
import { ShopImage } from '@/components/site/shop-image';
import { imageUrl } from '@/lib/catalogue';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/reservation';
import { useCartStore } from '@/store/useCartStore';

export function CartLines({ disabled = false }: { disabled?: boolean }) {
	const { cartItems, updateQuantity, loadingItems, removeFromCart } =
		useCartStore();

	return (
		<ul className="divide-y">
			{cartItems.map(({ article, quantity }) => {
				const busy = loadingItems.has(article.id!);
				return (
					<li
						key={article.id}
						className="flex items-start gap-3 py-5"
						aria-busy={busy}>
						<ShopImage
							src={imageUrl(article.image)}
							alt=""
							width={64}
							height={64}
							className="h-14 w-14 rounded-md object-cover sm:h-16 sm:w-16"
						/>
						<div className="min-w-0 flex-1">
							<div className="flex justify-between gap-2">
								<p className="break-words font-medium">
									{article.name}
								</p>
								<span className="shrink-0 tabular-nums">
									{formatPrice(article.price! * quantity)}
								</span>
							</div>
							<p className="mt-1 text-sm text-muted-foreground">
								{formatPrice(article.price!)} / {article.unit}
							</p>
							<div className="mt-2 flex items-center justify-between gap-2">
								<div className="flex items-center rounded-full border">
									<Button
										variant="ghost"
										size="icon"
										className="rounded-full"
										aria-label={`Diminuer la quantité de ${article.name}`}
										disabled={disabled || busy || quantity === 1}
										onClick={() =>
											updateQuantity(article, quantity - 1)
										}>
										<Minus />
									</Button>
									{busy ? (
										<Loader2 className="h-4 w-8 animate-spin" />
									) : (
										<input
											key={quantity}
											type="number"
											min={1}
											max={99}
											step={1}
											defaultValue={quantity}
											disabled={disabled}
											aria-label={`Quantité de ${article.name}`}
											className="w-8 bg-transparent text-center tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
											onKeyDown={event => {
												if (event.key === 'Enter')
													event.currentTarget.blur();
											}}
											onBlur={event => {
												const value =
													event.currentTarget.valueAsNumber;
												if (
													!Number.isInteger(value) ||
													value < 1 ||
													value > 99
												)
													event.currentTarget.value =
														String(quantity);
												else if (value !== quantity)
													void updateQuantity(article, value);
											}}
										/>
									)}
									<Button
										variant="ghost"
										size="icon"
										className="rounded-full"
										aria-label={`Augmenter la quantité de ${article.name}`}
										disabled={disabled || busy || quantity >= 99}
										onClick={() =>
											updateQuantity(article, quantity + 1)
										}>
										<Plus />
									</Button>
								</div>
								<Button
									variant="ghost"
									size="icon"
									aria-label={`Retirer ${article.name} du panier`}
									disabled={disabled || busy}
									onClick={() => removeFromCart(article)}>
									<Trash2 />
								</Button>
							</div>
						</div>
					</li>
				);
			})}
		</ul>
	);
}

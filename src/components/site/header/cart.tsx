'use client';

import { isByWeight, needsQuantityReview } from '@/lib/quantities';
import { ShoppingBag, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from '@/components/ui/sheet';
import { CartClearConfirmDialog } from '@/components/site/landingPage/cart-clear-confirm-dialog';
import { CartLines } from '@/components/site/checkout/cart-lines';
import { hasShopPrice, PRICE_DATE } from '@/lib/shop-prices';
import { loginLink } from '@/lib/login-target';
import { formatPrice } from '@/lib/reservation';
import { BUSINESS_INFO, PHONE_LINK } from '@/lib/site-seo';
import { useCartStore } from '@/store/useCartStore';

export function Cart({ className = '' }: { className?: string }) {
	const { data: session, status } = useSession();
	const owner = session?.user?.id ?? null;
	const {
		totalCartItems,
		cartItems,
		totalPrice,
		fetchCartItems,
		clearCart,
		loadingItems,
		isLoading,
		error,
	} = useCartStore();
	const [showClearConfirm, setShowClearConfirm] = useState(false);

	useEffect(() => {
		if (status !== 'loading') void fetchCartItems(owner);
	}, [fetchCartItems, owner, status]);

	return (
		<Sheet>
			<SheetTrigger asChild>
				<Button
					variant="link"
					size="icon"
					className={`relative ${className}`}
					aria-label={`Ouvrir le panier (${totalCartItems} référence${totalCartItems > 1 ? 's' : ''})`}>
					<ShoppingBag aria-hidden="true" />
					{totalCartItems > 0 && (
						<span
							aria-live="polite"
							className="absolute -right-1 -top-1 min-w-5 rounded-full bg-accent px-1 text-xs font-bold leading-5 text-accent-foreground">
							{totalCartItems}
						</span>
					)}
				</Button>
			</SheetTrigger>
			<SheetContent className="flex w-full flex-col gap-2 overflow-y-auto p-4 sm:max-w-md sm:gap-4 sm:p-5">
				<SheetHeader className="space-y-1 pr-6 text-left">
					<SheetTitle className="text-2xl">Votre panier</SheetTitle>
					<SheetDescription>
						{session?.user.canReserve ? (
							'Retrait à Fontaine, sans obligation d’achat.'
						) : session ? (
							<>
								Pour réserver, donnez l’adresse e-mail de votre compte
								au comptoir et demandez l’accès.{' '}
								<a
									className="whitespace-nowrap underline"
									href={PHONE_LINK}>
									{BUSINESS_INFO.phone}
								</a>
								.
							</>
						) : (
							<>
								Réservation sur autorisation au comptoir.{' '}
								<SheetClose asChild>
									<Link
										className="whitespace-nowrap text-accent underline"
										href="/faq#retrait">
										Comment l’obtenir ?
									</Link>
								</SheetClose>
							</>
						)}
					</SheetDescription>
				</SheetHeader>
				{isLoading ? (
					<p role="status">Chargement du panier…</p>
				) : error ? (
					<div className="space-y-4">
						<p role="alert">{error}</p>
						<Button onClick={() => fetchCartItems(owner)}>
							Réessayer
						</Button>
					</div>
				) : totalCartItems === 0 ? (
					<div className="flex flex-1 flex-col items-center justify-center gap-5">
						<ShoppingBag className="h-10 w-10 text-accent" />
						<p>Votre panier est vide.</p>
						<SheetClose asChild>
							<Link
								className="underline underline-offset-4"
								href="/products">
								Découvrir nos produits
							</Link>
						</SheetClose>
					</div>
				) : (
					<>
						<div className="min-h-36 flex-1 overflow-y-auto">
							<CartLines />
							<Button
								disabled={Boolean(loadingItems.size)}
								onClick={() => setShowClearConfirm(true)}
								variant="ghost">
								<Trash2 /> Vider le panier
							</Button>
							<CartClearConfirmDialog
								isOpen={showClearConfirm}
								onConfirm={async () => {
									await clearCart();
									setShowClearConfirm(false);
								}}
								onClose={() => setShowClearConfirm(false)}
							/>
						</div>
						<div className="space-y-2 border-t pt-2 sm:space-y-3 sm:pt-4">
							<p
								className="flex justify-between gap-3 font-semibold"
								aria-live="polite">
								{cartItems.some(needsQuantityReview) ? (
									<span>Quantité à vérifier</span>
								) : (
									<>
										<span>Total TTC estimé</span>
										<span>{formatPrice(totalPrice)}</span>
									</>
								)}
							</p>
							<p className="text-sm text-muted-foreground">
								{cartItems.some(i => hasShopPrice(i.article)) &&
									`* Prix TTC du ${PRICE_DATE}. `}
								{cartItems.some(i => isByWeight(i.article.unit))
									? 'Tarif du jour et pesée au retrait.'
									: 'Tarif du jour au retrait.'}{' '}
								<SheetClose asChild>
									<Link href="/cgv" className="underline">
										Conditions de réservation
									</Link>
								</SheetClose>
							</p>
							{loadingItems.size > 0 ? (
								<Button
									className="min-h-11 w-full"
									disabled
									variant="accent">
									Mise à jour du panier…
								</Button>
							) : (
								<SheetClose asChild>
									<Button
										className="min-h-11 w-full"
										variant="accent"
										asChild>
										<Link
											href={
												session
													? '/checkout'
													: loginLink('/checkout')
											}>
											{!session
												? 'Me connecter à mon compte'
												: session.user.canReserve
													? 'Préparer ma réservation'
													: 'Voir mon estimation'}
										</Link>
									</Button>
								</SheetClose>
							)}
						</div>
					</>
				)}
			</SheetContent>
		</Sheet>
	);
}

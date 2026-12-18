'use client';

import { unitChanged } from '@/lib/quantities';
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
import { formatPrice } from '@/lib/reservation';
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
			<SheetContent className="flex w-full flex-col px-5 sm:max-w-md">
				<SheetHeader className="pr-8 text-left">
					<SheetTitle className="text-2xl">Votre panier</SheetTitle>
					<SheetDescription>
						Retrait à Fontaine, sans obligation d’achat.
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
						<div className="flex-1 overflow-y-auto">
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
						<div className="space-y-3 border-t pt-4">
							<p
								className="flex justify-between gap-3 font-semibold"
								aria-live="polite">
								{cartItems.some(i =>
									unitChanged(i.unitAtAdd, i.article.unit),
								) ? (
									<span>Quantité à vérifier</span>
								) : (
									<>
										<span>Total TTC estimé</span>
										<span>{formatPrice(totalPrice)}</span>
									</>
								)}
							</p>
							<p className="text-sm text-muted-foreground">
								Le poids et le prix définitifs sont vérifiés en
								boutique.{' '}
								<SheetClose asChild>
									<Link href="/cgv" className="underline">
										Conditions de réservation et de vente
									</Link>
								</SheetClose>
							</p>
							<SheetClose asChild>
								<Button
									className="min-h-11 w-full"
									variant="accent"
									disabled={Boolean(loadingItems.size)}
									asChild>
									<Link href="/checkout">Vérifier ma réservation</Link>
								</Button>
							</SheetClose>
						</div>
					</>
				)}
			</SheetContent>
		</Sheet>
	);
}

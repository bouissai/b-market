'use client';
import { useState } from 'react';
import {
	AlertDialog,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { type CartMergeOption, useCartStore } from '@/store/useCartStore';
import {
	displayQuantity,
	validQuantity,
	unitChanged,
	minimumQuantity,
	needsQuantityReview,
} from '@/lib/quantities';
import { formatPrice, totals } from '@/lib/reservation';
import type { CartItem } from '@/types/cart';

function combine(local: CartItem[], stored: CartItem[]) {
	const items = new Map(stored.map(item => [item.article.id, item]));
	for (const item of local) {
		const existing = items.get(item.article.id);
		items.set(
			item.article.id,
			existing
				? { ...existing, quantity: existing.quantity + item.quantity }
				: item,
		);
	}
	return [...items.values()];
}

export function CartMergeDialog() {
	const { showMergePopup, localCart, remoteCart, handleMergeOption } =
		useCartStore();
	const [choice, setChoice] = useState<CartMergeOption>('merge');
	const [busy, setBusy] = useState(false);
	if (!showMergePopup) return null;
	const conflict = localCart.some(line => {
		const existing = remoteCart.find(r => r.article.id === line.article.id);
		return (
			existing &&
			unitChanged(
				existing.unitAtAdd ?? existing.article.unit,
				line.article.unit,
			)
		);
	});
	const merged = combine(localCart, remoteCart);
	const options = [
		{ id: 'merge', label: 'Réunir les deux paniers', items: merged },
		{ id: 'local', label: 'Garder celui de cet appareil', items: localCart },
		{ id: 'db', label: 'Garder celui de mon compte', items: remoteCart },
	] as const;
	const selection = options.find(o => o.id === choice)!.items;
	// Un ancien panier peut contenir moins de 1 kg de volaille entière.
	const adjusted = selection.map(item => {
		const min = minimumQuantity(item.article.unit, item.article.name);
		return item.quantity < min &&
			!unitChanged(item.unitAtAdd, item.article.unit)
			? { ...item, quantity: min }
			: item;
	});
	const correction =
		choice !== 'db' && adjusted.some((item, i) => item !== selection[i]);
	const invalid =
		selection.length > 100 ||
		selection.some(
			i => !validQuantity(i.quantity, i.unitAtAdd ?? i.article.unit),
		);
	const incompatible = conflict && choice === 'merge';
	async function confirm() {
		if (invalid || busy || incompatible) return;
		setBusy(true);
		try {
			await handleMergeOption(choice, adjusted);
		} finally {
			setBusy(false);
		}
	}
	return (
		<AlertDialog open>
			<AlertDialogContent className="max-h-[92dvh] overflow-y-auto gap-5">
				<AlertDialogHeader>
					<AlertDialogTitle>Quel panier garder ?</AlertDialogTitle>
					<AlertDialogDescription>
						{remoteCart.length
							? 'Réunir les deux paniers additionne les quantités d’un même article. Les montants TTC sont indicatifs.'
							: 'Vérifiez votre ancien panier avant de le transférer à votre compte.'}
					</AlertDialogDescription>
				</AlertDialogHeader>
				<fieldset className="grid gap-2 text-sm">
					<legend className="sr-only">Choix du panier</legend>
					{options
						.filter(o => remoteCart.length || o.id !== 'local')
						.map(o => (
							<label
								key={o.id}
								className={
									'flex items-center gap-3 justify-between p-3 border rounded-md cursor-pointer ' +
									(choice === o.id ? 'border-accent' : '')
								}>
								<input
									type="radio"
									name="basket"
									className="accent-accent size-4"
									checked={choice === o.id}
									onChange={() => setChoice(o.id)}
									disabled={busy}
								/>
								<span className="flex-1">
									{remoteCart.length
										? o.label
										: o.id === 'db'
											? 'Repartir avec un panier vide'
											: 'Transférer le panier de cet appareil'}
								</span>
								<strong>
									{(conflict && o.id === 'merge') ||
									o.items.some(needsQuantityReview)
										? 'À vérifier'
										: formatPrice(
												totals(
													o.items.map(i => ({
														price: i.article.price!,
														quantity: i.quantity,
													})),
												).total,
											)}
								</strong>
							</label>
						))}
				</fieldset>
				<ul
					aria-live="polite"
					className="max-h-44 overflow-y-auto divide-y">
					{!incompatible &&
						selection.map(({ article, quantity, unitAtAdd }) => (
							<li
								className="flex justify-between gap-3 py-2 text-sm"
								key={article.id}>
								<span>{article.name}</span>
								<strong className="whitespace-nowrap">
									{displayQuantity(
										quantity,
										unitAtAdd ?? article.unit,
									)}
								</strong>
							</li>
						))}
				</ul>
				{correction && !incompatible && (
					<p role="status">
						Pour les volailles entières de moins de 1 kg, valider ce
						panier portera le poids à 1 kg. Vous pourrez le modifier ou
						retirer la ligne.
					</p>
				)}
				{incompatible && (
					<p role="alert">
						Le même article apparaît avec deux unités différentes. Gardez
						un seul panier, puis vérifiez les quantités.
					</p>
				)}
				{invalid && !incompatible && (
					<p role="alert" className="text-sm">
						La quantité maximale est dépassée. Choisissez un seul panier.
					</p>
				)}
				<button
					type="button"
					className="shop-button"
					disabled={busy || invalid || incompatible}
					onClick={confirm}>
					{busy ? 'Mise à jour…' : 'Valider ce panier'}
				</button>
			</AlertDialogContent>
		</AlertDialog>
	);
}

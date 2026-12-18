'use client';

import { useState } from 'react';
import { PackageX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { displayQuantity } from '@/lib/quantities';
import { formatPrice, totals } from '@/lib/reservation';
import type { OrderDetailsDTO } from '@/types/order';
import { useLiveOrders } from './live-orders';

export function ReportShortage({ order }: { order: OrderDetailsDTO }) {
	const { disconnected, refresh } = useLiveOrders();
	const [open, setOpen] = useState(false);
	const [missing, setMissing] = useState<string[]>([]);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [confirmCancel, setConfirmCancel] = useState(false);
	const remaining = order.items.filter(item => !missing.includes(item.id));
	const allMissing = remaining.length === 0;
	const { total } = totals(remaining, order.promoDiscount ?? 0);

	function toggleDialog(value: boolean) {
		if (busy) return;
		setMissing([]);
		setError('');
		setConfirmCancel(false);
		setOpen(value);
	}

	async function report() {
		if (busy || !missing.length || disconnected) return;
		if (allMissing && !confirmCancel) {
			setConfirmCancel(true);
			return;
		}
		setBusy(true);
		setError('');
		try {
			const response = await fetch('/api/orders/' + order.id, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					expectedVersion: order.version,
					unavailableItemIds: missing,
				}),
			});
			if (!response.ok) {
				const body = await response.json().catch(() => null);
				const message =
					body?.message || 'Échec de la mise à jour. Vérifiez le bon.';
				if (response.status === 409 || response.status === 404) {
					setOpen(false);
					toast({ title: message, variant: 'destructive' });
				} else setError(message);
				return;
			}
			setOpen(false);
			toast({
				title: allMissing
					? 'Commande n°' + order.id + ' annulée'
					: 'Commande n°' +
						order.id +
						' en attente de la réponse du client',
			});
		} catch {
			setError(
				'Connexion interrompue. Vérifiez l’état du bon avant de réessayer.',
			);
		} finally {
			setBusy(false);
			refresh();
		}
	}

	return (
		<Dialog open={open} onOpenChange={toggleDialog}>
			<DialogTrigger asChild>
				<Button
					variant="outline"
					className="min-h-11 text-red-800 border-red-200 hover:bg-red-50 hover:text-red-900 print:hidden"
					disabled={disconnected}>
					<PackageX aria-hidden />
					Signaler une rupture
				</Button>
			</DialogTrigger>
			<DialogContent className="max-h-[94dvh] overflow-y-auto p-4 sm:p-6">
				<DialogHeader className="pr-5 text-left min-w-0">
					<DialogTitle className="leading-snug">
						{confirmCancel
							? 'Annuler toute la commande'
							: 'Rupture sur la commande'}{' '}
						n°{order.id}
						{confirmCancel && ' ?'}
					</DialogTitle>
					<DialogDescription className="break-words">
						{confirmCancel
							? 'Tous les articles manquent. La commande sera annulée définitivement et ' +
								order.customerName +
								' recevra un e-mail.'
							: 'Cochez les articles indisponibles pour cette commande de ' +
								order.customerName +
								'.'}
					</DialogDescription>
				</DialogHeader>
				{!confirmCancel && (
					<>
						<ul className="min-w-0 max-h-[39dvh] overflow-y-auto divide-y border-y">
							{order.items.map(item => (
								<li key={item.id}>
									<label className="flex items-center gap-3 p-3 cursor-pointer has-[:checked]:bg-red-50">
										<input
											type="checkbox"
											className="size-5 shrink-0 accent-red-800"
											checked={missing.includes(item.id)}
											disabled={busy}
											onChange={event => {
												setError('');
												setMissing(
													event.target.checked
														? [...missing, item.id]
														: missing.filter(
																id => id !== item.id,
															),
												);
											}}
										/>
										<span className="min-w-0 break-words flex-1 font-semibold">
											{item.name}
										</span>
										<span className="shrink-0">
											{displayQuantity(item.quantity, item.unit)}
										</span>
									</label>
								</li>
							))}
						</ul>
						<div role="status" className="text-sm space-y-2 min-w-0">
							{allMissing ? (
								<p className="font-bold text-red-800">
									Aucun article disponible. La commande devra être
									annulée.
								</p>
							) : (
								<>
									<p className="flex flex-wrap justify-between gap-2 font-bold">
										<span>
											{remaining.length} article
											{remaining.length > 1 ? 's' : ''} restant
											{remaining.length > 1 ? 's' : ''}
										</span>
										<span>{formatPrice(total)} TTC estimés</span>
									</p>
									<p>
										La préparation sera suspendue. Le client recevra
										un e-mail pour garder les articles restants ou
										tout annuler.
									</p>
								</>
							)}
						</div>
					</>
				)}
				{(error || disconnected) && (
					<p className="text-red-800 text-sm" role="alert">
						{error ||
							'Actualisation interrompue. Attendez la reconnexion.'}
					</p>
				)}
				<div className="flex gap-2 flex-col-reverse sm:flex-row sm:justify-end">
					<Button
						variant="outline"
						className="min-h-11"
						onClick={() =>
							confirmCancel
								? setConfirmCancel(false)
								: toggleDialog(false)
						}
						disabled={busy}>
						Revenir
					</Button>
					<Button
						className={
							'min-h-11 whitespace-normal ' +
							(allMissing
								? 'bg-red-800 text-white hover:bg-red-900'
								: '')
						}
						onClick={report}
						disabled={!missing.length || busy || disconnected}>
						{busy
							? 'Enregistrement…'
							: confirmCancel
								? 'Confirmer l’annulation'
								: allMissing
									? 'Annuler la commande…'
									: 'Demander l’accord du client'}
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
}

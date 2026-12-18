'use client';
import { useState } from 'react';
import { Check, CheckCheck, PackageCheck, X } from 'lucide-react';
import {
	AlertDialog,
	AlertDialogTrigger,
	AlertDialogContent,
	AlertDialogTitle,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogCancel,
	AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import type { OrderDetailsDTO, OrderStatusKey } from '@/types/order';
import { steps } from '@/lib/order-flow';
import { useLiveOrders } from './live-orders';

export function OrderActions({
	order,
	allowCancel = false,
}: {
	order: Pick<OrderDetailsDTO, 'id' | 'status' | 'version' | 'customerName'>;
	allowCancel?: boolean;
}) {
	const [busy, setBusy] = useState(false);
	const { refresh, disconnected } = useLiveOrders();
	const step = steps[order.status];
	if (!step && !(allowCancel && order.status === 'AWAITING_CUSTOMER'))
		return null;
	async function advance(status: OrderStatusKey) {
		if (busy) return;
		setBusy(true);
		try {
			const r = await fetch('/api/orders/' + order.id, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ expectedVersion: order.version, status }),
			});
			if (!r.ok) {
				const body = await r.json().catch(() => null);
				toast({
					title: 'Commande n°' + order.id,
					description: body?.message || 'Modification impossible.',
					variant: 'destructive',
				});
			} else {
				const label =
					status === 'PREPARING'
						? 'confirmée'
						: status === 'READY'
							? 'prête pour le retrait'
							: status === 'COMPLETED'
								? 'retirée'
								: 'annulée';
				toast({ title: 'Commande n°' + order.id + ' ' + label });
			}
		} catch {
			toast({
				title: 'Vérifiez l’état avant de réessayer.',
				variant: 'destructive',
			});
		} finally {
			refresh();
			setBusy(false);
		}
	}
	const Icon =
		step?.next === 'READY'
			? PackageCheck
			: step?.next === 'COMPLETED'
				? CheckCheck
				: Check;
	const action = step && (
		<Button
			disabled={busy || disconnected}
			className="min-h-11 whitespace-normal w-full"
			onClick={
				step.next === 'COMPLETED' ? undefined : () => advance(step.next)
			}>
			<Icon aria-hidden />
			{busy ? 'Mise à jour…' : step.label}
		</Button>
	);
	function confirm(cancel: boolean) {
		return (
			<AlertDialog>
				<AlertDialogTrigger asChild>
					{cancel ? (
						<Button
							variant="outline"
							className="min-h-11 text-red-800 w-full"
							disabled={busy || disconnected}>
							<X aria-hidden />
							Annuler la commande
						</Button>
					) : (
						action
					)}
				</AlertDialogTrigger>
				<AlertDialogContent>
					<AlertDialogTitle>
						{cancel ? 'Annuler' : 'Clôturer'} la commande n°{order.id} ?
					</AlertDialogTitle>
					<AlertDialogDescription className="break-words">
						{cancel
							? 'Un courriel d’annulation sera adressé à ' +
								order.customerName +
								'.'
							: 'Vérifiez que ' +
								order.customerName +
								' a réglé et retiré la commande.'}{' '}
						Cette action est définitive.
					</AlertDialogDescription>
					<AlertDialogFooter>
						<AlertDialogCancel>Revenir</AlertDialogCancel>
						<AlertDialogAction
							className={
								cancel ? 'bg-red-800 text-white hover:bg-red-900' : ''
							}
							onClick={() =>
								advance(cancel ? 'CANCELLED' : 'COMPLETED')
							}>
							{cancel
								? 'Confirmer l’annulation'
								: 'Confirmer le retrait'}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		);
	}
	return (
		<div className="space-y-2 print:hidden">
			{step?.next === 'COMPLETED' ? confirm(false) : action}
			{allowCancel && confirm(true)}
		</div>
	);
}

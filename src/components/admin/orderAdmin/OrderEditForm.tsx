'use client';

import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useLiveOrders } from './live-orders';
import { OrderItems } from './order-items';
import { useRouter } from 'next/navigation';
import { toast } from '@/hooks/use-toast';
import { totals, formatPrice, type OrderChanges } from '@/lib/reservation';
import type { OrderDetailsDTO } from '@/types/order';
import { useState } from 'react';

export default function OrderEditForm({ order }: { order: OrderDetailsDTO }) {
	const [open, setOpen] = useState(false);
	const [snapshot, setSnapshot] = useState(order);
	const [busy, setBusy] = useState(false);
	const { refresh } = useLiveOrders();
	const router = useRouter();
	const [note, setNote] = useState(order.note || '');
	const [items, setItems] = useState(order.items);
	const messageOnly = !!order.online || !!order.unavailableItems?.length;
	function toggle(value: boolean) {
		if (busy) return;
		if (value) {
			setNote(order.note ?? '');
			setItems(order.items);
			setSnapshot(order);
		}
		setOpen(value);
	}
	async function save() {
		if (busy || !items.length) return;
		const updates: OrderChanges['updates'] = [];
		for (const old of snapshot.items) {
			if (!items.some(i => i.id === old.id))
				updates.push({ action: 'delete', articleId: old.id });
		}
		for (const i of items) {
			const old = snapshot.items.find(o => o.id === i.id);
			if (!old)
				updates.push({
					action: 'add',
					articleId: i.articleId!,
					quantity: i.quantity,
				});
			else if (i.quantity !== old.quantity)
				updates.push({
					action: 'update',
					articleId: old.id,
					quantity: i.quantity,
				});
		}
		if (!updates.length && note === (snapshot.note ?? '')) {
			setOpen(false);
			return;
		}
		setBusy(true);
		try {
			const r = await fetch('/api/orders/' + order.id, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					expectedVersion: snapshot.version,
					note,
					updates,
				}),
			});
			if (!r.ok) {
				const body = await r.json().catch(() => null);
				toast({
					title: 'Modification impossible',
					description: body?.message || 'Réessayez après actualisation.',
					variant: 'destructive',
				});
				if (r.status === 409) setOpen(false);
			} else {
				toast({ title: 'Commande enregistrée' });
				setOpen(false);
			}
		} catch {
			toast({
				title: 'Vérifiez la commande avant de réessayer.',
				variant: 'destructive',
			});
		} finally {
			setBusy(false);
			refresh();
			router.refresh();
		}
	}
	return (
		<Dialog open={open} onOpenChange={toggle}>
			<DialogTrigger asChild>
				<Button variant="outline" size="sm">
					{messageOnly ? 'Message au client' : 'Modifier'}
				</Button>
			</DialogTrigger>
			<DialogContent className="max-w-lg max-h-[92dvh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>
						{messageOnly
							? 'Message pour la commande'
							: 'Modifier la commande'}{' '}
						n°{order.id}
					</DialogTitle>
					<DialogDescription>
						{messageOnly
							? 'Le client peut lire ce message dans le suivi de sa réservation.'
							: 'Les modifications apparaissent dans le compte du client.'}
					</DialogDescription>
				</DialogHeader>
				{!messageOnly && (
					<OrderItems
						items={items}
						original={snapshot.items}
						onChange={setItems}
						disabled={busy}
					/>
				)}
				<label className="block text-sm font-semibold">
					Message visible par le client
					<Textarea
						className="mt-2 font-normal"
						value={note}
						maxLength={1000}
						disabled={busy}
						onChange={e => setNote(e.target.value)}
					/>
				</label>
				<div className="flex flex-wrap items-center justify-between gap-2">
					{!messageOnly && (
						<strong>
							Total estimé{' '}
							{formatPrice(
								totals(items, snapshot.promoDiscount ?? 0).total,
							)}
						</strong>
					)}
					<Button
						type="button"
						disabled={busy || !items.length}
						onClick={save}>
						{busy ? 'Enregistrement…' : 'Enregistrer'}
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
}

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { imageUrl } from '@/lib/catalogue';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { BUSINESS_INFO, PHONE_LINK } from '@/lib/site-seo';
import { formatPrice, totals } from '@/lib/reservation';
import type { OrderDetailsDTO } from '@/types/order';
import { StatusBadge } from './status-badge';

const statusText = {
	PENDING:
		'Votre demande est enregistrée, sous réserve de disponibilité. Attendez la confirmation de la boutique avant de vous déplacer.',
	PREPARING:
		'La boutique prépare votre sélection. Attendez la confirmation du retrait avant de vous déplacer.',
	READY: 'Votre sélection est prête. Vous pouvez la retirer à la boutique à l’horaire convenu.',
	PENDING_PAYMENT:
		'Votre sélection est disponible pour le règlement en boutique.',
	COMPLETED: 'Votre réservation est terminée.',
	CANCELLED: 'Votre réservation est annulée.',
};

export function OrderDetail({
	order,
	receipt = false,
}: {
	order: OrderDetailsDTO;
	receipt?: boolean;
}) {
	const router = useRouter();
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');
	const { subtotal } = totals(order.items);
	const pending = order.status === 'PENDING';
	const finished = ['COMPLETED', 'CANCELLED'].includes(order.status);

	async function cancel() {
		setBusy(true);
		try {
			const response = await fetch('/api/orders/' + order.id, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ status: 'CANCELLED' }),
			});
			if (!response.ok) {
				const data = await response.json();
				setMessage(data.message || 'Annulation indisponible.');
				setBusy(false);
				return;
			}
			router.refresh();
		} catch {
			setMessage(
				'Vérifiez l’état de la demande dans votre historique ou contactez la boutique.',
			);
			setBusy(false);
		}
	}

	return (
		<div className="mx-auto max-w-3xl space-y-8 px-5 py-12">
			<Link
				className="inline-flex items-center gap-2 text-sm hover:underline"
				href="/order-history">
				<ArrowLeft size={16} /> Mes réservations
			</Link>
			<header className="space-y-4">
				<h1 className="text-3xl font-semibold sm:text-5xl">
					{receipt && pending ? 'Demande reçue' : 'Réservation'} n°
					{order.id}
				</h1>
				<div className="flex flex-wrap items-center gap-3">
					<StatusBadge status={order.status} />
					<span className="text-sm">
						{new Date(order.date).toLocaleDateString('fr-FR', {
							dateStyle: 'long',
							timeZone: 'Europe/Paris',
						})}
					</span>
				</div>
				<p>{statusText[order.status]}</p>
				{order.note && (
					<p className="break-words rounded-md border p-4">
						Message de la boutique — {order.note}
					</p>
				)}
			</header>
			<section>
				<h2 className="text-xl font-medium">Votre sélection</h2>
				<ul className="my-4 divide-y border-y">
					{order.items.map(item => (
						<li key={item.id} className="flex items-center gap-4 py-4">
							<Image
								alt=""
								src={imageUrl(item.image)}
								width={52}
								height={52}
								className="h-14 w-14 rounded-md object-cover"
							/>
							<div className="min-w-0 flex-1">
								<p className="break-words font-medium">{item.name}</p>
								<p className="text-sm">
									{item.quantity} × {formatPrice(item.price)} /{' '}
									{item.unit}
								</p>
							</div>
							<span className="tabular-nums">
								{formatPrice(item.quantity * item.price)}
							</span>
						</li>
					))}
				</ul>
				{subtotal > order.total && (
					<p className="mb-2 flex justify-between text-accent">
						<span>Remise</span>
						<span>− {formatPrice(subtotal - order.total)}</span>
					</p>
				)}
				<p className="flex justify-between gap-3 text-lg font-semibold">
					<span>Total TTC estimé</span>
					<span>{formatPrice(order.total)}</span>
				</p>
			</section>
			<section className="space-y-3">
				<h2 className="text-xl font-medium">B Market à Fontaine</h2>
				<p>{BUSINESS_INFO.address}</p>
				{!finished && (
					<p>
						Sans obligation d’achat. Vérifiez l’origine, les allergènes,
						le poids et le prix définitif avant tout achat et paiement sur
						place.
					</p>
				)}
				<p>
					Pour toute question, appelez le{' '}
					<a className="underline" href={PHONE_LINK}>
						{BUSINESS_INFO.phone}
					</a>
					.
				</p>
				<Link href="/cgv" className="inline-block text-sm underline">
					Conditions de réservation et de vente
				</Link>
			</section>
			{pending && (
				<AlertDialog>
					<AlertDialogTrigger asChild>
						<Button disabled={busy} variant="outline">
							Annuler ma demande
						</Button>
					</AlertDialogTrigger>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle>
								Annuler la demande n°{order.id} ?
							</AlertDialogTitle>
							<AlertDialogDescription>
								La boutique ne mettra pas ces articles de côté.
							</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel>Conserver ma demande</AlertDialogCancel>
							<AlertDialogAction onClick={cancel}>
								Confirmer l’annulation
							</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			)}
			{message && <p role="alert">{message}</p>}
		</div>
	);
}

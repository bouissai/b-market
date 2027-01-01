'use client';
import { loginLink } from '@/lib/login-target';
import { linePrice, displayQuantity } from '@/lib/quantities';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { HOURS_LABEL, OPEN_DAYS } from '@/lib/opening-hours';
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
import { BUSINESS_INFO, MAP_LINK, PHONE_LINK } from '@/lib/site-seo';
import { formatPrice, totals } from '@/lib/reservation';
import type { OrderDetailsDTO } from '@/types/order';
import { StatusBadge } from './status-badge';
import {
	currentSelection,
	ReplacementOffer,
	ReplacementHistory,
} from './replacement';

const statusText = {
	PENDING:
		'Votre demande est enregistrée, sous réserve de disponibilité. La boutique vous préviendra par e-mail à la confirmation, puis dès que votre sélection sera prête.',
	AWAITING_CUSTOMER:
		'La préparation est suspendue. Souhaitez-vous garder les articles disponibles ou annuler toute la réservation ?',
	PREPARING:
		'Réservation confirmée. Attendez l’e-mail indiquant que votre commande est prête avant de vous déplacer.',
	READY: 'Votre sélection est prête. Vous pouvez la retirer à la boutique pendant les heures d’ouverture.',
	PENDING_PAYMENT:
		'Votre sélection est disponible pour le règlement en boutique.',
	COMPLETED: 'Votre réservation est terminée.',
	CANCELLED: 'Votre réservation est annulée.',
};

function reservationMessage(order: OrderDetailsDTO, hasProposal: boolean) {
	if (hasProposal)
		return 'La boutique attend votre réponse avant de préparer la réservation. Aucun remplacement ne sera fait sans votre accord.';
	if (order.status === 'PENDING' && order.replacements?.length)
		return 'Votre réponse est enregistrée. La boutique doit encore confirmer la préparation.';
	if (order.unavailableItems?.length) {
		if (order.status === 'PENDING')
			return 'Vous avez choisi de garder les articles disponibles. La boutique doit encore confirmer la préparation.';
		if (
			order.status === 'CANCELLED' &&
			!order.items.length &&
			order.replacements?.[0]?.status !== 'CANCELLED'
		)
			return 'Tous les articles sont indisponibles. La boutique a annulé votre réservation.';
	}
	return statusText[order.status];
}

function ReservationActions({ order }: { order: OrderDetailsDTO }) {
	const router = useRouter();
	const waiting = order.status === 'AWAITING_CUSTOMER';
	const { proposal, items } = currentSelection(order);
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');
	async function respond(
		decision: 'accept' | 'decline' | 'replace' | 'remove' | 'cancel',
	) {
		if (busy) return;
		setBusy(true);
		setMessage('');
		try {
			const response = await fetch('/api/orders/' + order.id, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(
					waiting
						? {
								decision,
								expectedVersion: order.version,
								replacementId: proposal?.id,
							}
						: {
								status: 'CANCELLED',
								expectedVersion: order.version,
								cancelMyReservation: true,
							},
				),
			});
			if (response.status === 401) {
				router.replace(loginLink('/order-history/' + order.id));
				return;
			}
			if (!response.ok) {
				const data = await response.json().catch(() => null);
				setMessage(data?.message || 'Réponse non enregistrée. Réessayez.');
				setBusy(false);
			}
			router.refresh();
		} catch {
			setMessage(
				'Connexion interrompue. Vérifiez votre historique avant de réessayer.',
			);
			setBusy(false);
			router.refresh();
		}
	}

	return (
		<div className="space-y-3">
			<div
				className={
					proposal ? 'grid gap-3' : 'flex flex-col sm:flex-row gap-3'
				}>
				{proposal && (
					<>
						<Button
							variant="accent"
							className="min-h-12 whitespace-normal"
							disabled={busy}
							onClick={() => respond('replace')}>
							Accepter le remplacement
						</Button>
						{items.length > 0 && (
							<Button
								variant="outline"
								className="min-h-12 whitespace-normal"
								disabled={busy}
								onClick={() => respond('remove')}>
								Retirer l’article et garder le reste
							</Button>
						)}
					</>
				)}
				{waiting && !proposal && (
					<Button
						variant="accent"
						className="min-h-12 whitespace-normal"
						disabled={busy || !order.items.length}
						onClick={() => respond('accept')}>
						Garder les articles disponibles
					</Button>
				)}
				<AlertDialog>
					<AlertDialogTrigger asChild>
						<Button
							disabled={busy}
							variant={proposal ? 'ghost' : 'outline'}
							className="min-h-12 whitespace-normal">
							{waiting ? 'Tout annuler' : 'Annuler ma demande'}
						</Button>
					</AlertDialogTrigger>
					<AlertDialogContent className="max-h-[92dvh] overflow-y-auto">
						<AlertDialogHeader>
							<AlertDialogTitle>
								Annuler la réservation n°{order.id} ?
							</AlertDialogTitle>
							<AlertDialogDescription>
								{proposal && !items.length
									? 'Vous refusez le remplacement et annulez votre réservation. La boutique sera prévenue.'
									: waiting
										? 'Tous les articles, y compris ceux qui sont disponibles, seront annulés. La boutique sera prévenue.'
										: 'La boutique ne mettra pas ces articles de côté.'}
							</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel>Revenir</AlertDialogCancel>
							<AlertDialogAction
								disabled={busy}
								onClick={() =>
									respond(proposal ? 'cancel' : 'decline')
								}>
								Confirmer l’annulation
							</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			</div>
			{busy && <p role="status">Enregistrement en cours…</p>}
			{message && <p role="alert">{message}</p>}
		</div>
	);
}

export function OrderDetail({
	order,
	receipt = false,
}: {
	order: OrderDetailsDTO;
	receipt?: boolean;
}) {
	const router = useRouter();
	const { proposal, items } = currentSelection(order);
	const { subtotal } = totals(items);
	const pending = order.status === 'PENDING';
	const waiting = order.status === 'AWAITING_CUSTOMER';
	const finished = ['COMPLETED', 'CANCELLED'].includes(order.status);
	const unavailable = order.unavailableItems ?? [];
	const revised = unavailable.length > 0;
	const replacements = order.replacements ?? [];
	const cancelled = order.status === 'CANCELLED';
	const statusMessage = reservationMessage(order, !!proposal);

	useEffect(() => {
		if (finished) return;
		const controller = new AbortController();
		let busy = false;
		async function check() {
			if (document.hidden || busy) return;
			busy = true;
			try {
				const r = await fetch('/api/orders/' + order.id, {
					cache: 'no-store',
					signal: controller.signal,
				});
				if (r.status === 401) {
					router.replace(loginLink('/order-history/' + order.id));
					return;
				}
				if (r.ok && (await r.json()).version !== order.version)
					router.refresh();
			} catch {
				/* La page conserve le dernier état connu jusqu’à la reconnexion. */
			} finally {
				busy = false;
			}
		}
		const timer = setInterval(check, 20000);
		document.addEventListener('visibilitychange', check);
		return () => {
			clearInterval(timer);
			controller.abort();
			document.removeEventListener('visibilitychange', check);
		};
	}, [finished, order.id, order.version, router]);

	return (
		<div className="mx-auto max-w-3xl space-y-8 px-5 py-12">
			<Link
				className="inline-flex items-center gap-2 text-sm hover:underline"
				href="/order-history">
				<ArrowLeft size={16} /> Mes réservations
			</Link>
			<header className="space-y-4">
				<h1 className="text-3xl font-semibold sm:text-5xl">
					{receipt && pending && !revised && !replacements.length
						? 'Demande reçue'
						: 'Réservation'}{' '}
					n°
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
				<div role="status" className="border-l-2 border-accent pl-4">
					<p>{statusMessage}</p>
				</div>
				{!finished && !waiting && (
					<ol
						className="grid grid-cols-3 text-xs sm:text-sm gap-2"
						aria-label="Suivi de la réservation">
						{['Demande reçue', 'En préparation', 'Prête au retrait'].map(
							(step, i) => {
								const current =
									order.status === 'PENDING'
										? 0
										: order.status === 'PREPARING'
											? 1
											: 2;
								return (
									<li
										key={step}
										aria-current={current === i ? 'step' : undefined}
										className={
											'border-t-4 pt-3 ' +
											(current >= i
												? 'border-accent text-accent'
												: 'border-white/25 text-foreground/75')
										}>
										{step}
									</li>
								);
							},
						)}
					</ol>
				)}
				{order.customerNote && (
					<p className="rounded-md border p-4 break-words whitespace-pre-line">
						{replacements.length
							? 'Votre demande de découpe initiale'
							: 'Votre demande de découpe'}{' '}
						— {order.customerNote}
					</p>
				)}
				{order.note && order.note !== proposal?.message && (
					<p className="break-words rounded-md border p-4">
						Message de la boutique — {order.note}
					</p>
				)}
			</header>
			{proposal && (
				<section className="space-y-4 rounded-md border border-accent/40 bg-accent/5 p-4 sm:p-6">
					<ReplacementOffer
						proposal={proposal}
						hasOtherItems={items.length > 0}
						discounted={!!order.promoDiscount}
					/>
					<ReservationActions key={order.version} order={order} />
				</section>
			)}
			{revised && (
				<section className="rounded-md border border-accent/40 bg-accent/5 p-4">
					<h2 className="font-semibold text-accent">
						{unavailable.length === 1
							? 'Article indisponible'
							: 'Articles indisponibles'}
					</h2>
					<ul className="mt-2 space-y-1">
						{unavailable.map(item => (
							<li className="flex justify-between gap-3" key={item.id}>
								<span className="break-words min-w-0">{item.name}</span>
								<span className="shrink-0">
									{displayQuantity(item.quantity, item.unit)}
								</span>
							</li>
						))}
					</ul>
				</section>
			)}
			{items.length > 0 && (
				<section>
					<h2 className="text-xl font-medium">
						{cancelled && 'Sélection annulée'}
						{proposal && 'Autres articles disponibles'}
						{waiting && !proposal && 'Articles disponibles'}
						{!waiting && !cancelled && 'Votre sélection'}
					</h2>
					<ul className="my-4 divide-y border-y">
						{items.map(item => (
							<li key={item.id} className="flex items-center gap-3 py-4">
								<Image
									alt=""
									src={imageUrl(item.image)}
									width={52}
									height={52}
									className="h-14 w-14 rounded-md object-cover"
								/>
								<div className="min-w-0 flex-1">
									<p className="break-words font-medium">
										{item.name}
									</p>
									<p className="text-sm">
										{displayQuantity(item.quantity, item.unit)} ·{' '}
										{formatPrice(item.price)} / {item.unit}
									</p>
								</div>
								<span className="tabular-nums">
									{formatPrice(linePrice(item.price, item.quantity))}
								</span>
							</li>
						))}
					</ul>
					{!proposal && !cancelled && (
						<>
							{subtotal > order.total && (
								<p className="mb-2 flex justify-between text-accent">
									<span>Remise</span>
									<span>− {formatPrice(subtotal - order.total)}</span>
								</p>
							)}
							<p className="flex justify-between gap-3 text-lg font-semibold">
								<span>
									{waiting
										? 'Nouveau total TTC estimé'
										: 'Total TTC estimé'}
								</span>
								<span>{formatPrice(order.total)}</span>
							</p>
							<p className="mt-3 text-sm text-muted-foreground">
								Les prix sont indicatifs et peuvent varier selon la
								saison. Le prix du jour et le poids réel de la découpe
								déterminent le montant en boutique.
							</p>
						</>
					)}
				</section>
			)}
			{waiting && !proposal && (
				<ReservationActions key={order.version} order={order} />
			)}
			<ReplacementHistory replacements={replacements} />
			<section className="space-y-3">
				<h2 className="text-xl font-medium">B Market à Fontaine</h2>
				<p>{BUSINESS_INFO.address}</p>
				<p>
					{OPEN_DAYS}, {HOURS_LABEL}.
				</p>
				<div className="flex flex-wrap gap-4 text-sm text-accent">
					<a
						className="underline"
						href={MAP_LINK}
						target="_blank"
						rel="noopener noreferrer">
						Itinéraire
					</a>
					<Link className="underline" href="/contact#horaires">
						Horaires de la semaine
					</Link>
				</div>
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
			{pending && <ReservationActions key={order.version} order={order} />}
		</div>
	);
}

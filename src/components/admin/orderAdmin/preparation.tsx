'use client';
import { linePrice } from '@/lib/quantities';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Printer, Phone, Mail, Send } from 'lucide-react';
import type { OrderDetailsDTO } from '@/types/order';
import { Button } from '@/components/ui/button';
import { Brand } from '@/components/brand';
import { formatPrice, totals } from '@/lib/reservation';
import {
	steps,
	displayQuantity,
	phoneHref,
	mailEvents,
	type DeliveryState,
} from '@/lib/order-flow';
import { OrderActions } from './order-actions';
import { ProposeReplacement, ReplacementHistory } from './propose-replacement';
import { ReportShortage } from './report-shortage';
import { useLiveOrders } from './live-orders';
import OrderStatusBadge from './badge';
import OrderEditForm from './OrderEditForm';

const sentLabels = {
	sent: 'Envoyé',
	sending: 'En cours',
	failed: 'Échec',
	obsolete: 'Étape passée',
};
function Deliveries({ initial, id }: { initial: DeliveryState[]; id: number }) {
	const [rows, setRows] = useState(initial);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState(false);
	const { refresh } = useLiveOrders();
	const path = '/api/admin/orders/' + id + '/notifications';
	const sending = rows.some(n => n.state === 'sending');
	useEffect(() => {
		if (!sending) return;
		const controller = new AbortController();
		const interval = setInterval(async () => {
			if (document.hidden) return;
			try {
				const response = await fetch(path, {
					cache: 'no-store',
					signal: controller.signal,
				});
				if (!response.ok) throw Error();
				const data = await response.json();
				if (!controller.signal.aborted) {
					setRows(data);
					setError(false);
				}
			} catch {
				if (!controller.signal.aborted) setError(true);
			}
		}, 4000);
		return () => {
			clearInterval(interval);
			controller.abort();
		};
	}, [sending, path]);
	async function retry() {
		setBusy(true);
		try {
			const r = await fetch(path, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: '{}',
			});
			if (!r.ok) throw Error();
			setRows(await r.json());
			setError(false);
			refresh();
		} catch {
			setError(true);
		} finally {
			setBusy(false);
		}
	}
	return (
		<section
			id="envois"
			className="print:hidden space-y-3 border-t pt-5 text-sm scroll-mt-24">
			<h2 className="font-bold text-base flex gap-2 items-center">
				<Mail size={18} aria-hidden />
				E-mails de suivi
			</h2>
			{!rows.length ? (
				<p>Aucun envoi enregistré pour cette commande.</p>
			) : (
				rows.map(({ kind, state }) => (
					<div key={kind} className="flex gap-2 justify-between">
						<span>{mailEvents[kind].label}</span>
						<strong
							className={
								state === 'failed'
									? 'text-red-800'
									: state === 'sent'
										? 'text-emerald-800'
										: 'text-stone-600'
							}>
							{sentLabels[state]}
						</strong>
					</div>
				))
			)}
			{rows.some(n => n.state === 'failed') && (
				<Button
					className="w-full min-h-10"
					variant="outline"
					onClick={retry}
					disabled={busy}>
					<Send />
					{busy ? 'Envoi…' : 'Relancer les envois en échec'}
				</Button>
			)}
			{error && <p role="alert">Suivi indisponible. Actualisez la page.</p>}
		</section>
	);
}

export function Preparation({
	order,
	notifications,
}: {
	order: OrderDetailsDTO;
	notifications: DeliveryState[];
}) {
	const { pulse, tick } = useLiveOrders();
	const revision = pulse?.revision;
	const last = useRef(revision);
	const prevTick = useRef(tick);
	const router = useRouter();
	useEffect(() => {
		if (
			(last.current && last.current !== revision) ||
			prevTick.current !== tick
		)
			router.refresh();
		last.current = revision;
		prevTick.current = tick;
	}, [router, revision, tick]);
	const phone = phoneHref(order.customerPhone);
	const { subtotal } = totals(order.items);
	const active = !!steps[order.status];
	const waiting = order.status === 'AWAITING_CUSTOMER';
	const cancelled = order.status === 'CANCELLED';
	const unavailable = order.unavailableItems ?? [];
	const replacements = order.replacements ?? [];
	const pending = replacements.find(entry => entry.status === 'PROPOSED');
	const canReport = order.status === 'PENDING' || order.status === 'PREPARING';
	return (
		<article className="max-w-6xl w-full mx-auto p-4 sm:p-8 print:p-0 text-stone-900">
			<div className="flex flex-wrap gap-3 justify-between items-center mb-8 print:hidden">
				<Link
					href="/admin/orders"
					className="inline-flex items-center gap-2 text-sm font-bold hover:underline">
					<ArrowLeft size={17} />
					Commandes
				</Link>
				<div className="flex flex-wrap gap-2 items-center">
					{active && <OrderEditForm key={order.version} order={order} />}
					{!waiting && !cancelled && (
						<Button variant="outline" onClick={() => window.print()}>
							<Printer />
							Imprimer le bon
						</Button>
					)}
				</div>
			</div>
			<div className="hidden print:block mb-4">
				<Brand ink />
			</div>
			<div className="flex flex-wrap items-center gap-3">
				<h1 className="font-extrabold text-3xl tracking-tight">
					Commande n°{order.id}
				</h1>
				<OrderStatusBadge status={order.status} />
			</div>
			<p className="mt-2 text-sm text-stone-600">
				{new Date(order.date).toLocaleString('fr-FR', {
					dateStyle: 'long',
					timeStyle: 'short',
					timeZone: 'Europe/Paris',
				})}
			</p>
			{waiting && (
				<p
					role="status"
					className="my-5 border-l-4 border-violet-700 bg-violet-50 p-4 text-violet-950">
					<strong className="block">Préparation suspendue</strong>
					Attendez la réponse du client. S’il conserve sa commande, elle
					reviendra dans « À confirmer ».
				</p>
			)}
			{order.status === 'PENDING' &&
				(unavailable.length > 0 || replacements.length > 0) && (
					<p
						role="status"
						className="my-5 border-l-4 border-emerald-700 bg-emerald-50 p-4 text-emerald-950">
						{replacements.length
							? 'Le client a répondu.'
							: 'Le client accepte les articles restants.'}{' '}
						Vérifiez le bon mis à jour avant de confirmer la préparation.
					</p>
				)}
			{cancelled && (
				<p
					role="status"
					className="my-5 border-l-4 border-red-800 bg-red-50 p-4 font-bold text-red-950">
					Commande annulée · Ne pas préparer
				</p>
			)}
			<div className="grid gap-8 lg:gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] my-8">
				<section className="min-w-0">
					{replacements.length > 0 && (
						<ReplacementHistory
							entries={replacements}
							canKeepRest={order.items.length > 1}
						/>
					)}
					{order.customerNote && (
						<p className="text-amber-950 whitespace-pre-line p-4 rounded-md bg-amber-50 border border-amber-200 mb-6 break-words">
							<strong className="block mb-1">
								{replacements.length
									? 'Demande de découpe initiale'
									: 'Demande de découpe'}
							</strong>
							{order.customerNote}
						</p>
					)}
					{unavailable.length > 0 && (
						<section className="mb-6 text-red-900 border border-red-200 bg-red-50 rounded-md p-4 break-inside-avoid">
							<h2 className="font-bold">
								Indisponible{unavailable.length > 1 ? 's' : ''} · À
								exclure du bon
							</h2>
							<ul className="mt-2 text-sm space-y-1">
								{unavailable.map(item => (
									<li key={item.id} className="break-words">
										{displayQuantity(item.quantity, item.unit)} ·{' '}
										{item.name}
									</li>
								))}
							</ul>
						</section>
					)}
					{order.items.length > 0 && (
						<>
							<div className="flex flex-wrap gap-3 justify-between items-center">
								<h2 className="font-bold text-xl">
									{pending
										? 'Commande avant remplacement'
										: waiting
											? 'Articles proposés'
											: cancelled
												? 'Articles annulés'
												: 'Bon de préparation'}
								</h2>
								{canReport && (
									<div
										key={order.version}
										className="flex flex-wrap gap-2 print:hidden">
										{order.online && (
											<ProposeReplacement order={order} />
										)}
										<ReportShortage order={order} />
									</div>
								)}
							</div>
							{active && (
								<p className="text-stone-600 text-sm my-2 print:hidden">
									Cochez les articles au fur et à mesure. Ces repères
									restent sur cette page.
								</p>
							)}
							<ul className="divide-y border-y my-5" key={order.version}>
								{order.items.map(i => (
									<li key={i.id} className="break-inside-avoid">
										<label
											className={
												'flex items-center gap-3 py-5 ' +
												(active ? 'cursor-pointer' : '')
											}>
											{active && (
												<input
													type="checkbox"
													className="peer h-5 w-5 shrink-0 accent-emerald-700"
												/>
											)}
											<span className="min-w-0 flex-1 break-words peer-checked:text-stone-500 peer-checked:line-through">
												<strong className="block text-lg">
													{displayQuantity(i.quantity, i.unit)} ·{' '}
													{i.name}
												</strong>
												{pending?.itemId === i.id && (
													<span className="block font-semibold text-violet-900">
														Remplacement proposé · Ne pas préparer
													</span>
												)}
												<span className="text-sm text-stone-700">
													{formatPrice(i.price)} / {i.unit}
												</span>
											</span>
											<span className="tabular-nums text-sm shrink-0">
												{formatPrice(
													linePrice(i.price, i.quantity),
												)}
											</span>
										</label>
									</li>
								))}
							</ul>
							{subtotal > order.total && (
								<p className="flex justify-between mb-3">
									<span>Remise</span>
									<span>− {formatPrice(subtotal - order.total)}</span>
								</p>
							)}
							<p className="flex justify-between gap-2 text-lg font-bold">
								<span>
									{cancelled
										? 'Estimation avant annulation'
										: pending
											? 'Estimation avant remplacement'
											: 'Total TTC estimé'}
								</span>
								<span>{formatPrice(order.total)}</span>
							</p>
							{!cancelled && (
								<p className="text-xs text-stone-600 mt-2">
									Poids et prix indicatifs. À la remise, appliquez le
									tarif du jour et le poids réel de la découpe. Ce bon
									ne vaut pas facture.
								</p>
							)}
						</>
					)}
					{order.note && (
						<p className="break-words text-sm my-6 border-l-2 border-stone-400 pl-4 whitespace-pre-line">
							<strong className="block mb-2">
								Message visible par le client
							</strong>
							{order.note}
						</p>
					)}
				</section>
				<aside className="min-w-0 border rounded-lg bg-white p-5 space-y-6 self-start break-inside-avoid lg:sticky lg:top-24 print:static print:border-0 print:p-0">
					<div className="space-y-2 break-words">
						<h2 className="font-bold text-xl">{order.customerName}</h2>
						{phone && (
							<a
								href={phone}
								className="flex items-center gap-2 text-base font-bold underline">
								<Phone size={17} />
								{order.customerPhone}
							</a>
						)}
						<a
							className="inline-block text-sm underline print:hidden"
							href={'mailto:' + order.customerEmail}>
							{order.customerEmail}
						</a>
					</div>
					{(active || waiting) && (
						<div className="space-y-3 print:hidden">
							<OrderActions
								key={order.version}
								order={order}
								allowCancel
							/>
							{order.status === 'PENDING' && (
								<p className="text-xs leading-relaxed text-stone-600">
									Confirmer lance la préparation et prévient le client
									par e-mail.
								</p>
							)}
							{order.status === 'PREPARING' && (
								<p className="text-xs leading-relaxed text-stone-600">
									Le client recevra l’avis de retrait dès que vous
									indiquerez la commande prête.
								</p>
							)}
						</div>
					)}
					<Deliveries
						key={order.version + JSON.stringify(notifications)}
						initial={notifications}
						id={order.id}
					/>
				</aside>
			</div>
		</article>
	);
}

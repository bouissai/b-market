'use client';
import Link from 'next/link';
import { ArrowUpRight, Phone, MailWarning } from 'lucide-react';
import { formatPrice } from '@/lib/reservation';
import { displayQuantity, phoneHref, steps } from '@/lib/order-flow';
import { type QueueOrder, orderAge } from '@/lib/order-queue';
import { useLiveOrders } from './live-orders';
import { OrderActions } from './order-actions';
import OrderStatusBadge from './badge';

export function OrderTable({
	data,
	compact = false,
}: {
	data: QueueOrder[];
	compact?: boolean;
}) {
	const { lastCheck } = useLiveOrders();
	return (
		<ul className="divide-y border-y">
			{data.map(order => {
				const href = '/admin/orders/' + order.id;
				const phone = phoneHref(order.customerPhone);
				const unavailable = order.unavailableItems ?? [];
				const replacement = order.latestReplacementStatus;
				const waiting = order.status === 'AWAITING_CUSTOMER';
				const actionable = !compact && !!steps[order.status];
				const items = order.items.map(
					i => displayQuantity(i.quantity, i.unit) + ' ' + i.name,
				);
				return (
					<li
						key={order.id}
						className={
							'grid items-center gap-4 py-5 ' +
							(compact
								? 'sm:grid-cols-[1fr_auto_auto]'
								: 'xl:grid-cols-[minmax(12rem,1fr)_minmax(14rem,1.3fr)_auto_11rem]')
						}>
						<div className="min-w-0">
							<div className="flex items-center gap-2 flex-wrap mb-1.5">
								<OrderStatusBadge status={order.status} />
								{lastCheck > 0 && (
									<time
										dateTime={order.date}
										title={new Date(order.date).toLocaleString(
											'fr-FR',
											{ timeZone: 'Europe/Paris' },
										)}
										className="text-xs text-stone-600">
										{orderAge(order.date, lastCheck)}
									</time>
								)}
							</div>
							{waiting && replacement === 'PROPOSED' && (
								<p className="text-sm font-bold text-violet-900">
									Remplacement proposé
								</p>
							)}
							{order.status === 'PENDING' &&
								(unavailable.length > 0 ||
									replacement === 'REPLACED') && (
									<p className="text-sm font-bold text-emerald-800">
										{replacement === 'REMOVED'
											? 'Article retiré · reste accepté'
											: replacement === 'REPLACED' &&
												  !unavailable.length
												? 'Remplacement accepté'
												: 'Sélection acceptée par le client'}
									</p>
								)}
							<Link
								className="text-base font-bold break-words hover:underline"
								href={href}>
								#{order.id} · {order.customerName}{' '}
								<ArrowUpRight
									className="inline"
									size={16}
									aria-hidden
								/>
							</Link>
							{!compact && phone && (
								<a
									href={phone}
									className="mt-1 flex w-fit items-center gap-2 py-1 text-sm text-stone-700 hover:underline">
									<Phone size={14} aria-hidden />
									{order.customerPhone}
								</a>
							)}
							{order.mailProblem && (
								<Link
									className="mt-1 flex items-center gap-2 text-red-800 text-sm font-bold underline"
									href={href + '#envois'}>
									<MailWarning size={16} />
									Envoi à vérifier
								</Link>
							)}
						</div>
						{!compact && (
							<div className="min-w-0 text-sm space-y-1">
								{unavailable.length > 0 && (
									<p className="break-words text-red-800">
										<strong>
											Indisponible{unavailable.length > 1 ? 's' : ''}{' '}
											·{' '}
										</strong>
										{unavailable.map(i => i.name).join(', ')}
									</p>
								)}
								<p className="break-words leading-6">
									{waiting && <strong>Articles du bon · </strong>}
									{items.slice(0, 3).join(' · ')}
								</p>
								{items.length > 3 && (
									<Link href={href} className="underline">
										Voir les {items.length} lignes
									</Link>
								)}
								{order.customerNote && (
									<p className="px-3 py-2 bg-amber-50 rounded break-words text-amber-950">
										<strong>
											{replacement ? 'Découpe initiale' : 'Découpe'}{' '}
											·{' '}
										</strong>
										{order.customerNote}
									</p>
								)}
								{order.note && (
									<p className="break-words text-stone-700">
										<strong>Boutique · </strong>
										{order.note}
									</p>
								)}
							</div>
						)}
						<div className="flex xl:block justify-between gap-2 items-center">
							<span className="font-bold tabular-nums whitespace-nowrap">
								{items.length > 0 && order.status !== 'CANCELLED' && (
									<>
										{formatPrice(order.total)}{' '}
										<span className="text-xs font-normal text-stone-600">
											estimés
										</span>
									</>
								)}
							</span>
							{actionable && (
								<Link
									href={href}
									className="block text-sm underline underline-offset-4 py-1">
									Détail et bon
								</Link>
							)}
						</div>
						{actionable ? (
							<OrderActions key={order.version} order={order} />
						) : (
							<Link
								className="text-sm font-bold underline underline-offset-4"
								href={href}>
								Voir la commande
							</Link>
						)}
					</li>
				);
			})}
		</ul>
	);
}

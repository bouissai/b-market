'use client';
import OrderForm from './OrderForm';
import { OrderTable } from './orderTable';
import { useLiveOrders, useOrderQueue } from './live-orders';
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
import type { OrderSaveDTO } from '@/types/order';
import { queueKey, queueKeys, queues, type OrderQueue } from '@/lib/order-flow';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, RefreshCw, Search, ClipboardCheck } from 'lucide-react';
import { parseAsString, useQueryState } from 'nuqs';

export default function OrdersManagementContent() {
	const router = useRouter();
	const [status, setStatus] = useQueryState(
		'status',
		parseAsString.withDefault('active'),
	);
	const key = queueKey(status);
	const [q, setQ] = useState('');
	const [page, setPage] = useState(1);
	const [open, setOpen] = useState(status === 'new');
	const { refresh, disconnected, lastCheck, pulse } = useLiveOrders();
	const { data, failed } = useOrderQueue(key, q, page);
	const visibleQueues = queueKeys.filter(
		k => k !== 'issues' || key === 'issues' || pulse?.issues,
	);
	function changeQueue(next: OrderQueue) {
		setPage(1);
		void setStatus(next);
	}
	function changeDialog(value: boolean) {
		setOpen(value);
		if (!value && status === 'new') void setStatus(null);
	}
	async function save(payload: OrderSaveDTO) {
		try {
			const r = await fetch('/api/orders', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload),
			});
			const response = await r.json();
			if (!r.ok) {
				toast({
					title: response.message || 'Création impossible.',
					variant: 'destructive',
				});
				return;
			}
			changeDialog(false);
			refresh();
			router.push('/admin/orders/' + response.id);
		} catch {
			toast({
				title: 'Vérifiez la liste avant de réessayer.',
				variant: 'destructive',
			});
		}
	}
	return (
		<div className="px-4 sm:px-7 lg:px-9 py-5 sm:py-7 max-w-[1550px] w-full mx-auto">
			<header className="flex justify-between gap-2 sm:gap-4 flex-wrap items-start sm:items-end">
				<div>
					<h1 className="text-3xl tracking-tight font-extrabold">
						Commandes
					</h1>
					<div className="flex items-center gap-2 text-sm text-stone-600 mt-1">
						<span
							className={
								'h-2 w-2 rounded-full ' +
								(disconnected || failed
									? 'bg-red-700'
									: lastCheck
										? 'bg-emerald-600'
										: 'bg-stone-400')
							}
						/>
						{disconnected || failed
							? 'Actualisation interrompue'
							: lastCheck
								? 'Actualisé à ' +
									new Date(lastCheck).toLocaleTimeString('fr-FR', {
										timeZone: 'Europe/Paris',
									})
								: 'Connexion en cours…'}
						<button
							type="button"
							className="p-2 hover:bg-stone-100 rounded"
							aria-label="Actualiser les commandes"
							onClick={refresh}>
							<RefreshCw size={16} />
						</button>
					</div>
				</div>
				<Dialog open={open} onOpenChange={changeDialog}>
					<DialogTrigger asChild>
						<Button
							className="min-h-11 px-3"
							aria-label="Nouvelle commande">
							<Plus aria-hidden />
							<span className="sm:hidden">Ajouter</span>
							<span className="hidden sm:inline">Nouvelle commande</span>
						</Button>
					</DialogTrigger>
					<DialogContent className="sm:max-w-[625px] max-h-[92dvh] overflow-y-auto">
						<DialogHeader>
							<DialogTitle>Nouvelle commande</DialogTitle>
							<DialogDescription>
								Enregistrez une demande reçue en boutique ou par
								téléphone.
							</DialogDescription>
						</DialogHeader>
						<OrderForm
							onSubmit={save}
							onCancel={() => changeDialog(false)}
						/>
					</DialogContent>
				</Dialog>
			</header>
			{pulse?.issues ? (
				<p
					className="mt-4 text-sm text-red-800 bg-red-50 p-3 rounded"
					role="status">
					{pulse.issues} commande{pulse.issues > 1 ? 's' : ''} avec un
					e-mail en échec.{' '}
					<button
						className="underline font-bold"
						onClick={() => {
							setQ('');
							changeQueue('issues');
						}}>
						Vérifier les envois
					</button>
				</p>
			) : null}
			<div className="mt-3 mb-5 sm:my-7 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
				<select
					aria-label="Filtrer par état"
					value={key}
					className="w-full h-11 rounded-md border bg-white text-base px-3 font-semibold lg:hidden"
					onChange={event => changeQueue(queueKey(event.target.value))}>
					{visibleQueues.map(k => (
						<option key={k} value={k}>
							{queues[k].label}
							{data ? ' (' + data.counts[k] + ')' : ''}
						</option>
					))}
				</select>
				<nav
					aria-label="Filtrer par état"
					className="hidden lg:flex flex-wrap gap-1.5">
					{visibleQueues.map(k => (
						<button
							type="button"
							key={k}
							aria-pressed={key === k}
							onClick={() => changeQueue(k)}
							className={
								'px-3 min-h-10 rounded-md text-sm font-semibold ' +
								(key === k
									? 'bg-stone-900 text-white'
									: 'hover:bg-stone-100 text-stone-700 border')
							}>
							{queues[k].label}
							{data && (
								<span className="ml-1.5 tabular-nums opacity-90">
									{data.counts[k]}
								</span>
							)}
						</button>
					))}
				</nav>
				<label className="w-full sm:w-80 flex border bg-white rounded-md items-center gap-3 pl-3 focus-within:ring-2 ring-stone-600">
					<Search size={18} aria-hidden />
					<input
						type="search"
						maxLength={80}
						aria-label="Numéro de commande, client ou téléphone"
						className="w-full min-w-0 bg-transparent h-11 pr-3 text-base sm:text-sm focus:outline-none"
						placeholder="N° de commande, nom, téléphone…"
						value={q}
						onChange={e => {
							setPage(1);
							setQ(e.target.value);
						}}
					/>
				</label>
			</div>
			{failed && (
				<p role="alert" className="text-red-800 mb-4">
					La liste peut avoir changé.{' '}
					<button className="underline" onClick={refresh}>
						Réessayer
					</button>
				</p>
			)}
			{data ? (
				<>
					<p role="status" className="text-sm text-stone-600 mb-3">
						{data.counts[key]} commande{data.counts[key] !== 1 ? 's' : ''}
						{key === 'active'
							? ' · Les demandes à confirmer passent en premier.'
							: ''}
						{key === 'waiting' &&
							data.orders.length > 0 &&
							' · Préparation suspendue jusqu’à la réponse du client.'}
					</p>
					{data.orders.length ? (
						<OrderTable data={data.orders} />
					) : (
						<div className="border-y flex flex-col gap-3 items-center py-16 text-center">
							<ClipboardCheck
								size={34}
								aria-hidden
								className="text-stone-500"
							/>
							<h2 className="font-bold text-lg">
								{q
									? 'Aucun résultat'
									: key === 'active'
										? 'Aucune commande en cours'
										: 'Aucune commande dans cette liste'}
							</h2>
							<p className="text-sm text-stone-600">
								{q
									? 'Vérifiez le numéro ou le nom du client.'
									: key === 'waiting'
										? 'En cas de rupture, ouvrez le bon et choisissez « Signaler une rupture ».'
										: 'Les nouvelles demandes apparaissent automatiquement dans « À confirmer ».'}
							</p>
							{(q || key !== 'all') && (
								<Button
									variant="outline"
									className="mt-2"
									onClick={() => {
										setQ('');
										changeQueue('all');
									}}>
									Voir toutes les commandes
								</Button>
							)}
						</div>
					)}
					{data.pages > 1 && (
						<div className="flex gap-4 justify-center items-center mt-6 text-sm">
							<Button
								variant="outline"
								disabled={data.page <= 1}
								onClick={() => setPage(data.page - 1)}>
								Précédent
							</Button>
							{data.page} / {data.pages}
							<Button
								variant="outline"
								disabled={data.page >= data.pages}
								onClick={() => setPage(data.page + 1)}>
								Suivant
							</Button>
						</div>
					)}
				</>
			) : (
				!failed && <p role="status">Chargement des commandes…</p>
			)}
		</div>
	);
}

'use client';
import { useState, type FormEvent } from 'react';
import {
	Check,
	Phone,
	Clock3,
	Settings2,
	ShoppingBag,
	Monitor,
	Drumstick,
	Flame,
} from 'lucide-react';
import {
	Dialog,
	DialogContent,
	DialogTitle,
	DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
	channels,
	money,
	pickupTimes,
	roastQty,
	type Board,
	type RoastRow,
	type StaffRoast,
} from '@/lib/rotisserie';
import { useBoard } from './use-board';
import { ROAST_PRICE_CENTS } from '@/lib/shop-prices';

type Mode =
	| 'setup'
	| 'direct'
	| 'reserve'
	| 'ready'
	| 'cancel'
	| 'collect'
	| 'undoSale'
	| 'retry';
type Selection = { mode: Mode; snapshot: Board; row?: RoastRow; id: string };
const titles = {
	setup: 'Service du jour',
	direct: 'Vente directe',
	reserve: 'Mettre de côté',
	ready: 'Fin de cuisson',
	cancel: 'Annuler la réservation',
	collect: 'Confirmer le retrait',
	undoSale: 'Corriger une vente directe',
	retry: 'Relancer les e-mails',
};
const field =
	'w-full block font-normal mt-1 text-base bg-white border border-stone-300 rounded-lg px-3 h-11 min-w-0';
function DeskForm({
	choice,
	submit,
	saving,
	back,
	error,
}: {
	choice: Selection;
	submit: (v: StaffRoast, msg: string) => void;
	saving: boolean;
	back: () => void;
	error: string;
}) {
	const { mode, snapshot, row, id } = choice,
		{ day, service: s, now } = snapshot;
	const [channel, setChannel] = useState<'PHONE' | 'SHOP'>('PHONE');
	const slots = pickupTimes(
		s?.firstPickup ?? snapshot.defaults?.firstPickup ?? '11:30',
		now,
	);
	const [qty, setQty] = useState(1);
	const unit = qty > 1 ? 'poulets' : 'poulet';
	function act(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const data = new FormData(e.currentTarget);
		const read = (key: string) => String(data.get(key) ?? '').trim();
		if (mode === 'setup')
			return submit(
				{
					action: 'setup',
					day,
					version: s?.version ?? 0,
					priceCents: Math.round(
						Number(read('prix').replace(',', '.')) * 100,
					),
					total: Number(read('total')),
					firstPickup: read('heure'),
					perCustomer: Number(read('limite')),
					open: data.has('ouvert'),
				},
				'Stock du jour enregistré.',
			);
		if (mode === 'ready')
			return submit(
				{ action: 'ready', day, version: s!.version },
				'Cuisson terminée. Les clients du site seront prévenus.',
			);
		if (mode === 'direct')
			return submit(
				{ action: 'direct', id, day, qty },
				qty + ' ' + unit + ' remis au comptoir.',
			);
		if (mode === 'reserve')
			return submit(
				{
					action: 'reserve',
					id,
					channel,
					day,
					qty,
					name: read('nom'),
					phone: read('tel'),
					pickup: read('heure'),
				},
				'Réservation enregistrée pour ' + read('nom') + '.',
			);
		return submit(
			{ action: mode, id: row!.id, day },
			mode === 'retry'
				? 'Relance demandée.'
				: mode === 'collect'
					? 'Retrait enregistré.'
					: 'Stock libéré.',
		);
	}
	return (
		<form
			onSubmit={act}
			className="space-y-4 text-sm text-stone-900 [&_label]:font-semibold">
			<DialogTitle className="pr-6 text-xl">{titles[mode]}</DialogTitle>
			<DialogDescription className="text-stone-600">
				{mode === 'setup'
					? 'Comptez tous les poulets du jour, y compris les réservés et ceux déjà remis.'
					: mode === 'reserve'
						? 'Indiquez qui viendra et à quelle heure.'
						: mode === 'direct'
							? 'Pour un achat immédiat sans réservation préalable.'
							: mode === 'ready'
								? 'Les clients en attente ayant réservé sur le site recevront un e-mail.'
								: mode === 'cancel' || mode === 'undoSale'
									? 'La quantité redeviendra disponible à la vente. Vérifiez que vous pouvez la remettre en stock.'
									: mode === 'collect'
										? 'Vérifiez le nom avant de remettre la réservation.'
										: 'Seuls les envois encore nécessaires seront relancés.'}
			</DialogDescription>
			{mode === 'setup' && (
				<>
					<div className="grid grid-cols-2 gap-3">
						<label>
							Total du jour
							<input
								name="total"
								className={field}
								type="number"
								inputMode="numeric"
								min={Math.max(1, (s?.picked ?? 0) + (s?.reserved ?? 0))}
								max={999}
								required
								defaultValue={s?.total}
							/>
						</label>
						<label>
							Prix TTC (€)
							<input
								className={field}
								name="prix"
								inputMode="decimal"
								pattern="[0-9]{1,3}([.,][0-9]{1,2})?"
								placeholder="Par poulet"
								required
								defaultValue={(
									(s?.priceCents ??
										snapshot.defaults?.priceCents ??
										ROAST_PRICE_CENTS) / 100
								)
									.toFixed(2)
									.replace('.', ',')}
							/>
						</label>
					</div>
					<label className="block">
						Premier retrait
						<select
							name="heure"
							className={field}
							defaultValue={s?.firstPickup ?? '11:30'}>
							{pickupTimes('00:00', '00:00').map(t => (
								<option key={t}>{t}</option>
							))}
						</select>
					</label>
					<label className="block">
						Limite par compte sur le site
						<input
							name="limite"
							className={field}
							min="1"
							max="99"
							type="number"
							inputMode="numeric"
							defaultValue={
								s?.perCustomer ?? snapshot.defaults?.perCustomer ?? 2
							}
							required
						/>
					</label>
					<label className="flex items-center gap-3">
						<input
							type="checkbox"
							className="size-5 shrink-0"
							name="ouvert"
							defaultChecked={s?.open ?? false}
						/>
						Ouvrir les réservations sur le site
					</label>
					<p className="text-stone-600">
						Le stock s’affiche sur le site et en vitrine. Si vous laissez
						cette case décochée, seuls les bouchers peuvent réserver.
					</p>
				</>
			)}
			{mode === 'reserve' && (
				<>
					<div className="flex gap-2">
						{(['PHONE', 'SHOP'] as const).map(v => (
							<Button
								className="flex-1 h-11"
								key={v}
								variant={v === channel ? 'default' : 'outline'}
								type="button"
								onClick={() => setChannel(v)}
								aria-pressed={v === channel}>
								{channels[v]}
							</Button>
						))}
					</div>
					<label className="block">
						Nom du client
						<input
							className={field}
							name="nom"
							required
							maxLength={64}
							autoComplete="off"
						/>
					</label>
					<label className="block">
						Téléphone (facultatif)
						<input
							className={field}
							name="tel"
							type="tel"
							maxLength={23}
							autoComplete="off"
						/>
					</label>
					<label className="block">
						Retrait aujourd’hui
						<select
							className={field}
							name="heure"
							required
							defaultValue="">
							<option value="" disabled>
								Choisir une heure
							</option>
							{slots.map(t => (
								<option key={t}>{t}</option>
							))}
						</select>
					</label>
				</>
			)}
			{(mode === 'direct' || mode === 'reserve') && (
				<div className="flex items-center justify-between">
					<label htmlFor="qty">Poulets · {s?.left} libres</label>
					<div className="flex items-center gap-2">
						<Button
							aria-label="Retirer un poulet"
							disabled={qty <= 1}
							type="button"
							variant="outline"
							className="size-11 text-xl"
							onClick={() => setQty(qty - 1)}>
							−
						</Button>
						<input
							id="qty"
							type="number"
							inputMode="numeric"
							className="w-12 min-w-0 border rounded-lg h-11 text-center text-base"
							value={qty || ''}
							required
							min={1}
							max={s?.left}
							onChange={e => setQty(Number(e.target.value))}
						/>
						<Button
							type="button"
							variant="outline"
							aria-label="Ajouter un poulet"
							disabled={qty >= (s?.left ?? 0)}
							className="size-11 text-xl"
							onClick={() => setQty(qty + 1)}>
							+
						</Button>
					</div>
				</div>
			)}
			{row && (
				<div className="bg-stone-100 rounded-lg p-4 break-words">
					<b>{row.name}</b> · {row.pickup} · {roastQty(row.qty)}
				</div>
			)}
			{error && (
				<p
					role="alert"
					className="text-red-900 bg-red-50 p-3 font-semibold">
					{error}
				</p>
			)}
			<div className="flex gap-2">
				<Button
					className="h-12"
					type="button"
					disabled={saving}
					onClick={back}
					variant="outline">
					Retour
				</Button>
				<Button disabled={saving} type="submit" className="flex-1 h-12">
					{saving
						? 'Enregistrement…'
						: mode === 'direct'
							? 'Vendre · ' + money((s?.priceCents ?? 0) * qty)
							: mode === 'ready'
								? 'Prévenir les clients'
								: mode === 'setup'
									? 'Enregistrer'
									: mode === 'reserve'
										? 'Réserver'
										: mode === 'collect'
											? 'Remettre au client'
											: 'Confirmer'}
				</Button>
			</div>
		</form>
	);
}

export function RoastDesk() {
	const { data, save, offline, notice, clear, error, refresh, saving } =
		useBoard(true);
	const [choice, select] = useState<Selection | null>(null);
	if (!data)
		return (
			<div className="p-6" role="status">
				{offline ? (
					<Button onClick={refresh}>Recharger la rôtisserie</Button>
				) : (
					'Chargement du stock…'
				)}
			</div>
		);
	const { day, service: s, rows, now } = data;
	const pending = rows.filter(b => b.state === 'BOOKED'),
		closed = rows.filter(b => b.state !== 'BOOKED');
	const canBook = s && pickupTimes(s.firstPickup, now).length > 0;
	function choose(mode: Mode, row?: RoastRow) {
		clear();
		select({ mode, row, snapshot: data!, id: crypto.randomUUID() });
	}
	function line(b: RoastRow) {
		const active = b.state === 'BOOKED';
		return (
			<li
				key={b.id}
				className="py-4 border-b border-stone-200 flex flex-wrap gap-3 items-center justify-between">
				<div className="min-w-0 flex gap-3">
					<div className="text-center rounded-lg px-2 py-2 bg-stone-100 text-sm self-start">
						<b className="block">{b.pickup}</b>
						<span>× {b.qty}</span>
					</div>
					<div className="break-words min-w-0">
						<b>{b.name}</b>
						<p className="text-sm text-stone-600">
							{channels[b.channel]} ·{' '}
							{b.state === 'CANCELLED'
								? 'Annulé'
								: active
									? money(b.qty * b.priceCents) + ' estimés'
									: 'Remis'}
						</p>
						{b.phone && (
							<a
								href={'tel:' + b.phone.replace(/[^+0-9]/g, '')}
								className="underline inline-flex gap-1 items-center">
								<Phone size={14} />
								{b.phone}
							</a>
						)}
					</div>
				</div>
				<div className="flex flex-wrap gap-2 items-center">
					{b.failed && (
						<Button
							variant="outline"
							className="text-red-800"
							disabled={offline}
							onClick={() => choose('retry', b)}>
							Relancer l’e-mail
						</Button>
					)}
					{active && (
						<>
							<Button
								variant="outline"
								className="min-h-11"
								disabled={offline}
								onClick={() => choose('cancel', b)}>
								Annuler
							</Button>
							<Button
								className="min-h-11"
								disabled={offline}
								onClick={() => choose('collect', b)}>
								<Check />
								Remettre
							</Button>
						</>
					)}
					{!active && b.channel === 'DIRECT' && b.state === 'PICKED' && (
						<Button
							variant="outline"
							disabled={offline}
							onClick={() => choose('undoSale', b)}>
							Corriger la vente
						</Button>
					)}
				</div>
			</li>
		);
	}
	return (
		<div className="w-full max-w-4xl mx-auto p-4 sm:p-8 text-stone-950">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl sm:text-3xl font-extrabold">
						Rôtisserie
					</h1>
					<p className="text-sm mt-1 text-stone-600 first-letter:uppercase">
						{new Date(day + 'T12:00Z').toLocaleDateString('fr-FR', {
							timeZone: 'Europe/Paris',
							weekday: 'long',
							day: 'numeric',
							month: 'long',
						})}{' '}
						· {now}
					</p>
				</div>
				{s && (
					<Button
						variant="outline"
						className="min-h-11"
						disabled={offline}
						onClick={() => choose('setup')}>
						<Settings2 />
						Ajuster le stock
					</Button>
				)}
			</div>
			{offline && (
				<div
					role="alert"
					className="bg-red-50 p-4 text-red-900 font-bold my-4">
					Connexion interrompue. Stock à vérifier.{' '}
					<button className="underline" onClick={refresh}>
						Actualiser
					</button>
				</div>
			)}
			{notice && (
				<p
					role="status"
					className="p-3 my-3 bg-emerald-50 text-emerald-950">
					{notice}
				</p>
			)}
			{!s ? (
				<div className="my-8 max-w-lg">
					<Drumstick size={42} className="text-amber-800" />
					<h2 className="text-xl mt-4 font-bold">
						Combien de poulets aujourd’hui ?
					</h2>
					<p className="mt-2 mb-5">
						Indiquez le nombre mis à cuire avant le premier appel. Aucun
						stock n’est repris de la veille. Vous pouvez ouvrir un service
						même en dehors du jeudi et du dimanche.
					</p>
					<Button
						className="h-12"
						disabled={offline}
						onClick={() => choose('setup')}>
						Ouvrir le service
					</Button>
				</div>
			) : (
				<>
					<section className="my-5 border-y py-4 flex flex-wrap gap-x-6 gap-y-3 items-center">
						<div
							className={
								'min-w-32 grow ' +
								(s.left ? 'text-emerald-900' : 'text-red-800')
							}>
							<p className="font-bold">Disponibles</p>
							<p className="tabular-nums text-6xl font-extrabold">
								{offline ? '—' : s.left}
								<span className="font-medium text-xl text-stone-500">
									{' '}
									/ {s.total}
								</span>
							</p>
						</div>
						<dl className="grow flex gap-x-6">
							<div>
								<dt className="text-sm text-stone-600">Réservés</dt>
								<dd className="text-3xl font-bold">{s.reserved}</dd>
							</div>
							<div>
								<dt className="text-sm text-stone-600">Remis</dt>
								<dd className="text-3xl font-bold">{s.picked}</dd>
							</div>
						</dl>
					</section>
					<div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
						<Button
							className="h-12 bg-emerald-900 hover:bg-emerald-950 text-white"
							disabled={offline || s.left < 1 || !canBook}
							onClick={() => choose('reserve')}>
							<Clock3 />
							Réserver pour plus tard
						</Button>
						<Button
							variant="outline"
							className="h-12"
							disabled={offline || s.left < 1}
							onClick={() => choose('direct')}>
							<ShoppingBag />
							Vente directe
						</Button>
					</div>
					<p className="my-3 text-sm text-stone-600">
						{money(s.priceCents)} pièce ·{' '}
						{s.open && canBook
							? 'Retrait dès ' + s.firstPickup + ' · Site ouvert'
							: 'Réservation par téléphone ou sur place'}{' '}
						· {s.ready ? 'Cuisson terminée' : 'Cuisson en cours'}
					</p>
					<div className="flex flex-wrap gap-x-6 gap-y-2 items-center mb-7">
						{!s.ready && (
							<Button
								variant="outline"
								className="text-amber-900 h-11"
								disabled={offline}
								onClick={() => choose('ready')}>
								<Flame />
								Cuisson terminée
							</Button>
						)}
						<a
							href="/rotisserie/affichage"
							target="_blank"
							rel="noreferrer"
							className="inline-flex items-center gap-2 underline text-sm py-3">
							<Monitor size={17} />
							Écran vitrine
						</a>
					</div>
					<h2 className="text-xl font-bold">
						Retraits à venir · {pending.length}
					</h2>
					{pending.length ? (
						<ul>{pending.map(line)}</ul>
					) : (
						<p className="py-4 text-stone-600">
							Aucun retrait en attente.
						</p>
					)}
					{closed.length > 0 && (
						<details className="mt-5" open={closed.some(r => r.failed)}>
							<summary className="cursor-pointer font-bold py-3">
								Ventes, retraits et annulations ({closed.length})
							</summary>
							<ul>{closed.map(line)}</ul>
						</details>
					)}
				</>
			)}
			<Dialog
				open={!!choice}
				onOpenChange={v => {
					if (!v && !saving) select(null);
				}}>
				<DialogContent className="bg-white max-h-[92dvh] sm:max-w-md overflow-y-auto p-4 sm:p-6">
					{choice && (
						<DeskForm
							choice={choice}
							error={error}
							saving={saving}
							back={() => select(null)}
							submit={async (v, n) => {
								if (await save(v, n)) select(null);
							}}
						/>
					)}
				</DialogContent>
			</Dialog>
		</div>
	);
}

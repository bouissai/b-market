'use client';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { useUserStore } from '@/store/useUserStore';
import { usePromoCodeStore } from '@/store/usePromoCodeStore';
import { normalizeWords } from '@/lib/kitchen';
import { formatPrice, totals } from '@/lib/reservation';
import type { OrderDetailsDTO, OrderSaveDTO } from '@/types/order';
import { OrderItems } from './order-items';

interface OrderFormProps {
	onSubmit: (data: OrderSaveDTO) => Promise<void>;
	onCancel: () => void;
}

export default function OrderForm({ onSubmit, onCancel }: OrderFormProps) {
	const { users, fetchUsers, isLoading } = useUserStore();
	const { allPromoCodes, fetchAllPromoCodes } = usePromoCodeStore();
	const [query, setQuery] = useState('');
	const [userId, setUserId] = useState('');
	const [items, setItems] = useState<OrderDetailsDTO['items']>([]);
	const [note, setNote] = useState('');
	const [promoId, setPromoId] = useState('');
	const [busy, setBusy] = useState(false);
	const user = users.find(u => u.id === userId);
	const promo = allPromoCodes.find(p => p.id === promoId);
	const { total, reduction } = totals(items, promo?.discount);
	useEffect(() => {
		void fetchUsers();
		void fetchAllPromoCodes();
	}, [fetchUsers, fetchAllPromoCodes]);

	const words = normalizeWords(query).split(' ');
	const matches = query.trim()
		? users
				.filter(u => {
					const label = normalizeWords(
						[u.firstname, u.lastname, u.phone, u.email].join(' '),
					);
					return words.every(w => label.includes(w));
				})
				.slice(0, 12)
		: [];
	const canSubmit = !!user && items.length > 0 && !busy;
	async function save() {
		if (!canSubmit) return;
		setBusy(true);
		try {
			await onSubmit({
				userId: user.id,
				total,
				note,
				promoCodeId: promo?.id ?? null,
				orderItems: items.map(i => ({
					articleId: i.articleId!,
					quantity: i.quantity,
				})),
			});
		} finally {
			setBusy(false);
		}
	}
	return (
		<div className="space-y-5 min-w-0">
			<section className="space-y-2">
				<h3 className="text-sm font-semibold">Client</h3>
				{user ? (
					<div className="text-sm p-3 border rounded-md flex flex-wrap items-center justify-between gap-2">
						<div className="min-w-0 break-words">
							<strong>
								{user.firstname} {user.lastname}
							</strong>
							<p>{user.email}</p>
							{user.phone}
						</div>
						<button
							type="button"
							className="font-bold underline"
							disabled={busy}
							onClick={() => {
								setUserId('');
								setQuery('');
							}}>
							Changer
						</button>
					</div>
				) : (
					<>
						<Input
							aria-label="Rechercher un client"
							type="search"
							autoComplete="off"
							disabled={busy}
							value={query}
							onChange={e => setQuery(e.target.value)}
							placeholder="Nom, e-mail ou téléphone"
						/>
						{query.trim() &&
							(matches.length ? (
								<ul className="max-h-44 overflow-y-auto divide-y rounded border">
									{matches.map(u => (
										<li key={u.id}>
											<button
												className="p-3 text-left w-full hover:bg-stone-100 text-sm break-words"
												type="button"
												onClick={() => setUserId(u.id)}>
												<strong>
													{u.firstname} {u.lastname}
												</strong>{' '}
												{u.phone}
												<br />
												{u.email}
											</button>
										</li>
									))}
								</ul>
							) : (
								<p className="text-sm" role="status">
									{isLoading
										? 'Chargement…'
										: 'Aucun compte trouvé. Vérifiez les coordonnées du client.'}
								</p>
							))}
					</>
				)}
			</section>
			<OrderItems items={items} onChange={setItems} disabled={busy} />
			{allPromoCodes.length > 0 && (
				<label className="text-sm block font-semibold">
					Code promo
					<select
						value={promoId}
						disabled={busy}
						onChange={e => setPromoId(e.target.value)}
						className="w-full border rounded-md h-10 px-2 mt-2 bg-white">
						<option value="">Aucun code</option>
						{allPromoCodes.map(p => (
							<option key={p.id} value={p.id}>
								{p.code} · −
								{p.discount < 1
									? Math.round(p.discount * 100) + ' %'
									: formatPrice(p.discount)}
							</option>
						))}
					</select>
				</label>
			)}
			<label className="text-sm block font-semibold">
				Message visible par le client
				<Textarea
					className="mt-2 font-normal"
					disabled={busy}
					maxLength={1000}
					value={note}
					onChange={e => setNote(e.target.value)}
					placeholder="Précisions sur la découpe ou le retrait"
				/>
			</label>
			<div className="space-y-3">
				{reduction > 0 && (
					<p className="text-sm">Remise de {formatPrice(reduction)}</p>
				)}
				<p className="flex items-center justify-between font-bold">
					<span>Total TTC estimé</span>
					{formatPrice(total)}
				</p>
				<p className="text-sm text-stone-600">
					Poids demandé et tarifs indicatifs. Le montant sera calculé au
					retrait selon la pesée et les prix du jour. Le client recevra un
					e-mail quand vous confirmerez la préparation.
				</p>
				<div className="flex flex-wrap justify-end gap-2">
					<Button
						variant="outline"
						type="button"
						onClick={onCancel}
						disabled={busy}>
						Annuler
					</Button>
					<Button type="button" disabled={!canSubmit} onClick={save}>
						{busy ? 'Création…' : 'Créer la commande'}
					</Button>
				</div>
			</div>
		</div>
	);
}

'use client';

import { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { QuantityPicker } from '@/components/quantity-picker';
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
import { parsePrice, priceText } from '@/lib/article-admin';
import {
	displayQuantity,
	isWholeBird,
	linePrice,
	minimumQuantity,
	unitChanged,
	validQuantity,
} from '@/lib/quantities';
import { formatPrice, replacementName, totals } from '@/lib/reservation';
import { useArticleStore } from '@/store/useArticleStore';
import type { ArticleGetDto } from '@/types/article';
import type {
	OrderDetailsDTO,
	ReplacementDTO,
	ReplacementRequest,
} from '@/types/order';
import { useLiveOrders } from './live-orders';

type Item = OrderDetailsDTO['items'][number];
const field =
	'block w-full min-h-11 mt-1 rounded-md border bg-white px-3 py-2 text-base font-normal';
const statusLabels = {
	PROPOSED: 'En attente de réponse',
	REPLACED: 'Remplacement accepté',
	REMOVED: 'Article retiré',
	CANCELLED: 'Commande annulée',
};

function describe(item: Pick<Item, 'name' | 'unit' | 'quantity' | 'price'>) {
	return (
		item.name +
		' · ' +
		displayQuantity(item.quantity, item.unit) +
		' à ' +
		formatPrice(item.price) +
		' / ' +
		item.unit +
		' · ' +
		formatPrice(linePrice(item.price, item.quantity))
	);
}

export function ReplacementHistory({
	entries,
	canKeepRest,
}: {
	entries: ReplacementDTO[];
	canKeepRest: boolean;
}) {
	return (
		<section className="mb-6 space-y-3 break-words print:hidden">
			<h2 className="font-bold text-lg">Propositions de remplacement</h2>
			{entries.map(entry => (
				<div
					key={entry.id}
					className="border rounded-md p-4 text-sm space-y-2">
					<p className="flex flex-wrap justify-between gap-1">
						<strong>
							{entry.status === 'CANCELLED' && !entry.answeredAt
								? 'Annulée par la boutique'
								: statusLabels[entry.status]}
						</strong>
						{(entry.answeredAt || entry.status === 'PROPOSED') && (
							<span className="text-stone-600">
								{new Date(
									entry.answeredAt ?? entry.createdAt,
								).toLocaleString('fr-FR', {
									dateStyle: 'short',
									timeStyle: 'short',
									timeZone: 'Europe/Paris',
								})}
							</span>
						)}
					</p>
					<p>Demandé · {describe(entry.original)}</p>
					<p>Proposé · {describe(entry.replacement)}</p>
					{entry.message && (
						<p className="whitespace-pre-line border-l-2 pl-3">
							{entry.message}
						</p>
					)}
					{entry.status === 'PROPOSED' && (
						<p className="font-semibold">
							Avec remplacement · {formatPrice(entry.totalWith)}
							{canKeepRest && (
								<>
									{' '}
									· Sans cet article ·{' '}
									{formatPrice(entry.totalWithout)}
								</>
							)}
						</p>
					)}
				</div>
			))}
		</section>
	);
}

function withoutBirdCount(name: string) {
	return name
		.trim()
		.replace(/(?:\s*·\s*\d+\s+pièces?)+$/iu, '')
		.trim();
}

function ProposalFields({
	order,
	item,
	article,
	busy,
	onSend,
}: {
	order: OrderDetailsDTO;
	item: Item;
	article: ArticleGetDto;
	busy: boolean;
	onSend: (proposal: ReplacementRequest['proposal']) => void;
}) {
	const same = article.id === item.articleId;
	const { unit } = article;
	const wholeBird = isWholeBird(article.name, unit);
	const initialName = same ? item.name : article.name;
	const [name, setName] = useState(
		wholeBird ? withoutBirdCount(initialName) : initialName,
	);
	const [countInput, setCountInput] = useState('');
	const [priceInput, setPriceInput] = useState(
		priceText(
			same && !unitChanged(item.unit, unit) ? item.price : article.price,
		),
	);
	const [quantity, setQuantity] = useState(
		!unitChanged(item.unit, unit) &&
			validQuantity(item.quantity, unit, article.name)
			? item.quantity
			: minimumQuantity(unit, article.name),
	);
	const [message, setMessage] = useState('');
	const price = parsePrice(priceInput);
	const remaining = order.items.filter(line => line.id !== item.id);
	const discount = order.promoDiscount ?? 0;
	const validCount = !wholeBird || /^[1-9]\d?$/.test(countInput);
	const baseName = wholeBird ? withoutBirdCount(name) : name.trim();
	const proposal =
		price && baseName && baseName.length <= 120 && validCount
			? {
					itemId: item.id,
					articleId: article.id,
					name: baseName,
					birdCount: wholeBird ? Number(countInput) : undefined,
					price,
					unit,
					quantity,
					message: message.trim(),
				}
			: null;
	const previewName = proposal && replacementName(proposal, article);
	const birdError = !validCount
		? 'Indiquez un nombre entier de volailles de 1 à 99.'
		: proposal && !previewName
			? 'Prévoyez au moins 1 kg par volaille, soit ' +
				displayQuantity(Number(countInput), unit) +
				' au total.'
			: '';
	const unchanged =
		same &&
		previewName === item.name &&
		quantity === item.quantity &&
		price === item.price &&
		!unitChanged(item.unit, unit);
	const replacement =
		proposal && previewName ? { ...proposal, name: previewName } : null;
	const { disconnected } = useLiveOrders();

	return (
		<>
			<label className="block font-semibold">
				Nom proposé au client
				<input
					className={field}
					required
					maxLength={120}
					value={name}
					onChange={event => setName(event.target.value)}
				/>
			</label>
			{wholeBird && (
				<label className="block font-semibold">
					Nombre de volailles
					<input
						className={field}
						inputMode="numeric"
						required
						pattern="[1-9][0-9]?"
						value={countInput}
						aria-invalid={!!countInput && !!birdError}
						onChange={event => setCountInput(event.target.value)}
					/>
				</label>
			)}
			<div className="flex flex-wrap gap-3 items-end">
				<div className="space-y-1">
					<p className="font-semibold">Quantité</p>
					<QuantityPicker
						name={article.name}
						unit={unit}
						quantity={quantity}
						onChange={setQuantity}
						disabled={busy}
					/>
				</div>
				<label className="block flex-1 min-w-36 font-semibold break-words">
					Prix unitaire (€ / {unit})
					<input
						className={field}
						inputMode="decimal"
						value={priceInput}
						required
						aria-invalid={price === null}
						onChange={event => setPriceInput(event.target.value)}
					/>
				</label>
			</div>
			<label className="block font-semibold">
				Message au client <span className="font-normal">(facultatif)</span>
				<textarea
					className={field}
					rows={2}
					maxLength={500}
					placeholder="Je n’ai plus de rumsteck. Un bifteck dans la poire vous conviendrait-il ?"
					value={message}
					onChange={event => setMessage(event.target.value)}
				/>
			</label>
			<div
				role="status"
				className="rounded-md bg-stone-100 p-3 break-words space-y-1">
				<p>Demandé · {describe(item)}</p>
				{!replacement ? (
					<p className="text-red-800">
						{birdError ||
							(price === null
								? 'Indiquez un prix entre 0,01 et 99 999,99 € avec deux décimales au maximum.'
								: 'Indiquez un nom de 1 à 120 caractères.')}
					</p>
				) : unchanged ? (
					<p>
						Précisez la nouvelle découpe dans le nom ou choisissez un
						autre article.
					</p>
				) : (
					<>
						<p>Proposé · {describe(replacement)}</p>
						<p className="font-bold">
							Total TTC estimé{discount > 0 && ' après remise'} ·{' '}
							{formatPrice(order.total)} →{' '}
							{formatPrice(
								totals([...remaining, replacement], discount).total,
							)}
						</p>
						{remaining.length > 0 ? (
							<p>
								Sans cet article ·{' '}
								{formatPrice(totals(remaining, discount).total)}
							</p>
						) : (
							<p>
								Seul article du bon. Le client peut accepter ou tout
								annuler.
							</p>
						)}
					</>
				)}
			</div>
			<Button
				type="button"
				className="w-full min-h-11"
				disabled={!replacement || unchanged || disconnected || busy}
				onClick={() => proposal && replacement && onSend(proposal)}>
				{busy ? 'Envoi…' : 'Envoyer la proposition'}
			</Button>
		</>
	);
}

export function ProposeReplacement({ order }: { order: OrderDetailsDTO }) {
	const { disconnected, refresh } = useLiveOrders();
	const {
		articles,
		fetchArticles,
		isLoading,
		error: loadError,
	} = useArticleStore();
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [item, setItem] = useState(order.items[0]);
	const [articleId, setArticleId] = useState(item.articleId);

	function selectItem(next: Item) {
		setError('');
		setItem(next);
		setArticleId(next.articleId);
	}

	async function send(proposal: ReplacementRequest['proposal']) {
		if (busy || disconnected) return;
		setBusy(true);
		setError('');
		try {
			const response = await fetch('/api/orders/' + order.id, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					expectedVersion: order.version,
					proposal,
				} satisfies ReplacementRequest),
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
				title: 'Proposition enregistrée · En attente de la réponse du client',
			});
		} catch {
			setError('Connexion interrompue. Vérifiez le bon avant de réessayer.');
		} finally {
			setBusy(false);
			refresh();
		}
	}

	const blocked = new Set(
		[...order.items, ...(order.unavailableItems ?? [])]
			.filter(line => line.id !== item.id)
			.map(line => line.articleId),
	);
	const options = open
		? articles
				.filter(a => !blocked.has(a.id))
				.sort(
					(a, b) =>
						Number(b.id === item.articleId) -
							Number(a.id === item.articleId) ||
						a.name.localeCompare(b.name, 'fr'),
				)
		: [];
	const article = options.find(a => a.id === articleId);

	return (
		<Dialog
			open={open}
			onOpenChange={value => {
				if (busy) return;
				if (value) {
					selectItem(order.items[0]);
					void fetchArticles();
				}
				setOpen(value);
			}}>
			<DialogTrigger asChild>
				<Button
					variant="outline"
					className="min-h-11 h-auto whitespace-normal print:hidden"
					disabled={disconnected}>
					<ArrowLeftRight aria-hidden /> Proposer un remplacement
				</Button>
			</DialogTrigger>
			<DialogContent className="max-h-[94dvh] grid-cols-1 overflow-y-auto p-4 sm:p-6">
				<DialogHeader className="pr-6 text-left">
					<DialogTitle className="leading-snug">
						Proposer un remplacement
					</DialogTitle>
					<DialogDescription>
						Le client recevra un e-mail. La préparation de la commande n°
						{order.id} sera suspendue jusqu’à sa réponse depuis son
						compte.
					</DialogDescription>
				</DialogHeader>
				{isLoading ? (
					<p role="status">Chargement des articles…</p>
				) : loadError ? (
					<p role="alert">
						Catalogue indisponible.{' '}
						<button className="underline" onClick={() => fetchArticles()}>
							Réessayer
						</button>
					</p>
				) : (
					<fieldset
						disabled={busy}
						className="space-y-3 text-sm min-w-0"
						onChange={() => setError('')}>
						<label className="block font-semibold">
							Article indisponible
							<select
								className={field}
								value={item.id}
								onChange={event =>
									selectItem(order.items[event.target.selectedIndex])
								}>
								{order.items.map(line => (
									<option key={line.id} value={line.id}>
										{line.name} ·{' '}
										{displayQuantity(line.quantity, line.unit)}
									</option>
								))}
							</select>
						</label>
						<label className="block font-semibold">
							Article proposé
							<select
								className={field}
								value={article?.id ?? ''}
								onChange={event => setArticleId(event.target.value)}>
								{!article && (
									<option disabled value="">
										Choisir un article du catalogue
									</option>
								)}
								{options.map(a => (
									<option key={a.id} value={a.id}>
										{a.id === item.articleId
											? 'Autre découpe · '
											: ''}
										{a.name} · {a.categoryName}
									</option>
								))}
							</select>
						</label>
						{article && (
							<ProposalFields
								key={item.id + ':' + article.id}
								order={order}
								item={item}
								article={article}
								busy={busy}
								onSend={send}
							/>
						)}
					</fieldset>
				)}
				{(error || disconnected) && (
					<p className="text-red-800 text-sm" role="alert">
						{error ||
							'Actualisation interrompue. Attendez la reconnexion.'}
					</p>
				)}
			</DialogContent>
		</Dialog>
	);
}

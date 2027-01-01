import { displayQuantity, linePrice } from '@/lib/quantities';
import { formatPrice } from '@/lib/reservation';
import type {
	OrderDetailsDTO,
	ReplacementDTO,
	ReplacementLine,
} from '@/types/order';

export function currentSelection(order: OrderDetailsDTO) {
	const proposal =
		order.status === 'AWAITING_CUSTOMER'
			? order.replacements?.find(item => item.status === 'PROPOSED')
			: undefined;
	const items = proposal
		? order.items.filter(item => item.id !== proposal.itemId)
		: order.items;
	return { proposal, items };
}

function Product({ label, item }: { label: string; item: ReplacementLine }) {
	return (
		<div className="min-w-0">
			<p className="text-sm text-muted-foreground">{label}</p>
			<p className="break-words font-semibold">{item.name}</p>
			<p className="text-sm">
				{displayQuantity(item.quantity, item.unit)} ·{' '}
				{formatPrice(item.price)} / {item.unit}
			</p>
			<p className="font-medium tabular-nums">
				{formatPrice(linePrice(item.price, item.quantity))}
			</p>
		</div>
	);
}

export function ReplacementOffer({
	proposal,
	hasOtherItems,
	discounted,
}: {
	proposal: ReplacementDTO;
	hasOtherItems: boolean;
	discounted: boolean;
}) {
	return (
		<>
			<h2 className="text-xl font-semibold text-accent">
				Proposition du boucher
			</h2>
			<p className="whitespace-pre-line break-words">{proposal.message}</p>
			<div className="grid gap-4 border-y py-4 sm:grid-cols-2">
				<Product label="Article indisponible" item={proposal.original} />
				<Product label="Remplacement proposé" item={proposal.replacement} />
			</div>
			<div>
				<h3 className="font-medium">
					Total TTC estimé {discounted && 'après remise'}
				</h3>
				<dl className="mt-2 space-y-1 text-sm tabular-nums">
					<div className="flex justify-between gap-2 text-muted-foreground">
						<dt>Avant modification</dt>
						<dd>{formatPrice(proposal.totalBefore)}</dd>
					</div>
					<div className="flex justify-between gap-2">
						<dt>Avec le remplacement</dt>
						<dd className="font-semibold">
							{formatPrice(proposal.totalWith)}
						</dd>
					</div>
					{hasOtherItems && (
						<div className="flex justify-between gap-2">
							<dt>Sans cet article</dt>
							<dd className="font-semibold">
								{formatPrice(proposal.totalWithout)}
							</dd>
						</div>
					)}
					<div className="flex justify-between gap-2">
						<dt>Annulation sans frais</dt>
						<dd>{formatPrice(0)}</dd>
					</div>
				</dl>
				<p className="mt-3 text-sm text-muted-foreground">
					Le tarif du jour s’applique au retrait. Le poids net compte
					uniquement pour les articles au kilo.
				</p>
			</div>
		</>
	);
}

const answers = {
	PROPOSED: null,
	REPLACED: 'Remplacement accepté',
	REMOVED: 'Article retiré',
	CANCELLED: 'Réservation annulée',
};

export function ReplacementHistory({
	replacements,
}: {
	replacements: ReplacementDTO[];
}) {
	const history = replacements.filter(r => answers[r.status]);
	if (!history.length) return null;
	return (
		<section>
			<h2 className="text-xl font-medium">Historique des propositions</h2>
			<ul className="mt-3 divide-y border-y">
				{history.map(r => (
					<li className="space-y-2 py-4 text-sm break-words" key={r.id}>
						<div className="flex flex-wrap items-baseline justify-between gap-2">
							<h3 className="font-semibold text-accent">
								{r.status === 'CANCELLED' && !r.answeredAt
									? 'Annulée par la boutique'
									: answers[r.status]}
							</h3>
							{r.answeredAt && (
								<time
									dateTime={r.answeredAt}
									className="text-muted-foreground">
									{new Date(r.answeredAt).toLocaleString('fr-FR', {
										dateStyle: 'medium',
										timeStyle: 'short',
										timeZone: 'Europe/Paris',
									})}
								</time>
							)}
						</div>
						<p>
							Article demandé · {r.original.name} (
							{displayQuantity(r.original.quantity, r.original.unit)})
							<br />
							Remplacement proposé · {r.replacement.name} (
							{displayQuantity(
								r.replacement.quantity,
								r.replacement.unit,
							)}
							)
						</p>
						<p className="whitespace-pre-line text-muted-foreground">
							{r.message}
						</p>
					</li>
				))}
			</ul>
		</section>
	);
}

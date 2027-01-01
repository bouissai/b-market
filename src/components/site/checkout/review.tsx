import { hasShopPrice } from '@/lib/shop-prices';
import { displayQuantity, linePrice } from '@/lib/quantities';
import { formatPrice } from '@/lib/reservation';
import { BUSINESS_INFO } from '@/lib/site-seo';
import type { CartItem } from '@/types/cart';

export function Review({
	items,
	email,
	note,
}: {
	items: CartItem[];
	email: string;
	note: string;
}) {
	return (
		<div className="space-y-4">
			<h2 className="text-xl font-bold">Vérifiez votre demande</h2>
			<ul className="divide-y border-y">
				{items.map(({ article, quantity }) => (
					<li
						key={article.id}
						className="flex justify-between gap-3 py-2 text-sm leading-relaxed">
						<span className="min-w-0 break-words">
							<strong>{displayQuantity(quantity, article.unit)}</strong>{' '}
							· {article.name}
							{!hasShopPrice(article) && (
								<span className="block text-xs text-muted-foreground">
									Prix indicatif
								</span>
							)}
						</span>
						<span className="tabular-nums whitespace-nowrap">
							{formatPrice(linePrice(article.price!, quantity))}
						</span>
					</li>
				))}
			</ul>
			{note.trim() && (
				<p className="whitespace-pre-line break-words text-sm">
					<strong>Consignes pour la boutique</strong>
					<br />
					{note.trim()}
				</p>
			)}
			<div className="space-y-2 break-words text-sm leading-relaxed">
				<p>
					<strong>Retrait au {BUSINESS_INFO.address}</strong>
					<br />
					Attendez l’avis de retrait envoyé à {email} avant de venir
					pendant les heures d’ouverture.
				</p>
				<p className="text-muted-foreground">
					Un article manque ? La boutique vous prévient par e-mail. Vous
					pouvez accepter le remplacement proposé, garder uniquement les
					articles disponibles ou tout annuler. Si rien n’est disponible et
					qu’aucun remplacement n’est proposé, la boutique annule la
					demande.
				</p>
				<p className="text-muted-foreground">
					Vérifiez l’origine, les allergènes, les quantités et le prix en
					boutique avant de régler en caisse. Vous pouvez refuser l’achat
					sans frais.
				</p>
			</div>
		</div>
	);
}

import Link from 'next/link';
import { isByWeight, isWholeBird } from '@/lib/quantities';
import { originNotice } from '@/lib/rayons';
import { priceNotice } from '@/lib/shop-prices';
import { BUSINESS_INFO, PHONE_LINK } from '@/lib/site-seo';
import type { ArticleGetDto } from '@/types/article';

type Product = Pick<ArticleGetDto, 'name' | 'unit' | 'price' | 'categoryName'>;

export function ProductGuidance({ article }: { article: Product }) {
	const { name, unit, categoryName } = article;
	const byWeight = isByWeight(unit);
	const food = name !== 'Charbon de bois';
	const cutToOrder =
		byWeight && originNotice(categoryName) && !isWholeBird(name, unit);

	return (
		<div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
			{cutToOrder && (
				<p>
					À l’étape Retrait, notez le produit et le nombre de pièces dans «
					Découpe ou emballage ».
				</p>
			)}
			<p>
				<strong className="text-foreground">
					{priceNotice([article])}
				</strong>{' '}
				{byWeight
					? 'Le total dépend du poids net et du prix au kilo le jour du retrait.'
					: 'Le tarif du jour s’applique au retrait.'}
			</p>
			<p>
				<Link href="/faq#retrait" className="underline underline-offset-4">
					Réservation en ligne après activation au comptoir
				</Link>
				, sans obligation d’achat.
			</p>
			<p className="border-t pt-3">
				{!food ? (
					'Une question sur ce produit ? Appelez le '
				) : (
					<>
						<strong className="block text-foreground">
							Composition et allergènes
						</strong>
						Avant de réserver, renseignez-vous au{' '}
					</>
				)}
				<a
					className="whitespace-nowrap text-accent underline underline-offset-4"
					href={PHONE_LINK}>
					{BUSINESS_INFO.phone}
				</a>
				.
				{food &&
					' Consultez les informations écrites sur le lot en boutique avant l’achat.'}
			</p>
		</div>
	);
}

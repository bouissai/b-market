import { BUSINESS_INFO, pageMetadata, PHONE_LINK } from '@/lib/site-seo';
import Link from 'next/link';
import { OPEN_DAYS, HOURS_LABEL, CLOSED_DAY } from '@/lib/opening-hours';

export const metadata = pageMetadata(
	'/faq',
	'Questions sur la réservation et le retrait',
	'Comment réserver vos viandes halal, vérifier le prix au kilo, retrouver une demande et organiser votre retrait chez B Market à Fontaine.',
);

export default function FaqPage() {
	return (
		<article className="shop-width !max-w-3xl py-14 md:py-20">
			<h1 className="shop-heading mb-8">Questions fréquentes</h1>
			<div className="divide-y [&_h2]:font-bold [&_h2]:text-xl [&_h2]:mb-3 [&_section]:py-6 [&_p]:leading-relaxed [&_p]:text-muted-foreground [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-4">
				<section>
					<h2>Où se trouve la boucherie Bouissa ?</h2>
					<p>
						B Market, la boucherie halal de Hassan Bouissa, se situe au{' '}
						{BUSINESS_INFO.address}, près de Grenoble. Retrouvez{' '}
						<Link href="/contact#horaires">
							les horaires et l’itinéraire
						</Link>{' '}
						ou appelez le <a href={PHONE_LINK}>{BUSINESS_INFO.phone}</a>.
					</p>
				</section>
				<section id="retrait">
					<h2>Comment fonctionne le retrait en boutique ?</h2>
					<p>
						Choisissez vos <Link href="/products">produits</Link>, ajustez
						les quantités dans le panier et connectez-vous pour
						transmettre votre demande. La confirmation indique le début de
						la préparation. Attendez l’e-mail indiquant que votre
						réservation est prête avant de venir. Vous décidez de l’achat
						et réglez sur place. Nous ne proposons pas de livraison par ce
						service.
					</p>
				</section>
				<section>
					<h2>Peut-on réserver moins d’un kilo ?</h2>
					<p>
						Oui, dès 250 g, puis par tranches de 250 g. Vous pouvez
						ajuster le poids dans le panier et préciser la découpe
						souhaitée. Les articles à la pièce ou en sachet se réservent à
						l’unité.
					</p>
				</section>
				<section>
					<h2>Pourquoi le total est-il estimé ?</h2>
					<p>
						Pour les produits au poids, la découpe peut varier légèrement.
						Le montant définitif dépend du poids net mesuré en boutique et
						du prix TTC au kilo. Vous pouvez vérifier les{' '}
						<Link href="/cgv">conditions de réservation et de vente</Link>{' '}
						avant de vous décider.
					</p>
				</section>
				<section id="produits">
					<h2>Où consulter l’origine et les allergènes ?</h2>
					<p>
						Consultez la fiche du produit et vérifiez les informations
						écrites sur le lot en boutique avant l’achat. L’absence de
						mention en ligne ne garantit jamais l’absence d’allergènes.
						Pour connaître la composition d’une préparation ou l’origine
						d’une viande, appelez le{' '}
						<a href={PHONE_LINK}>{BUSINESS_INFO.phone}</a>.
					</p>
				</section>
				<section>
					<h2>Comment modifier ou annuler une demande ?</h2>
					<p>
						Vous pouvez annuler une demande en attente dans{' '}
						<Link href="/order-history">mes réservations</Link>. Pour une
						modification ou une annulation après confirmation, appelez la
						boucherie. La réservation reste sans obligation d’achat.
					</p>
				</section>
				<section>
					<h2>Quels sont les horaires de la boucherie Bouissa ?</h2>
					<p>
						{OPEN_DAYS}, {HOURS_LABEL}. {CLOSED_DAY}. Retrouvez{' '}
						<Link href="/contact">l’itinéraire et les coordonnées</Link>.
					</p>
				</section>
				<section>
					<h2>Comment prévoir les quantités pour une réception ?</h2>
					<p>
						Précisez le nombre de personnes et les plats envisagés dans
						votre <Link href="/events#contact">demande de devis</Link>.
						L’équipe vous conseillera selon les morceaux choisis.
					</p>
				</section>
			</div>
		</article>
	);
}

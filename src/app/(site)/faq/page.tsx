import { BUSINESS_INFO, pageMetadata, PHONE_LINK } from '@/lib/site-seo';
import { PRICE_DATE } from '@/lib/shop-prices';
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
			<div className="divide-y [&_h2]:font-bold [&_h2]:text-xl [&_h2]:mb-3 [&_section]:py-6 [&_p]:leading-relaxed [&_p]:text-muted-foreground [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-4 [&_a[href^='tel']]:whitespace-nowrap">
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
				<section id="retrait" className="scroll-mt-24">
					<h2>Qui peut réserver en ligne ?</h2>
					<p>
						Tout le monde peut consulter le catalogue et estimer son
						panier. La boutique active la réservation en ligne au cas par
						cas pour les clients qu’elle connaît. Lors de votre passage au
						comptoir, indiquez l’adresse e-mail de votre{' '}
						<Link href="/auth">compte B Market</Link>. Pour une question,
						appelez le <a href={PHONE_LINK}>{BUSINESS_INFO.phone}</a>.
					</p>
				</section>
				<section>
					<h2>Comment fonctionne le retrait en boutique ?</h2>
					<p>
						Une fois le service activé, connectez-vous, choisissez vos{' '}
						<Link href="/products">produits</Link> et envoyez votre
						demande depuis le panier. La boutique vérifie le stock et vous
						confirme la préparation par e-mail. Attendez le message de
						retrait avant de venir. Vous décidez de l’achat et réglez sur
						place. Ce service ne prévoit pas de livraison.
					</p>
				</section>
				<section>
					<h2>Que se passe-t-il si un produit manque ?</h2>
					<p>
						La boutique vous prévient par e-mail. Dans{' '}
						<Link href="/order-history">mes réservations</Link>, consultez
						les produits disponibles et le nouveau total estimé. Vous
						pouvez accepter cette sélection ou annuler toute la demande.
						La boutique attend votre réponse avant de poursuivre. Si tous
						les produits manquent, la demande est annulée.
					</p>
				</section>
				<section>
					<h2>Peut-on réserver moins d’un kilo ?</h2>
					<p>
						Oui, dès 250 g, puis par tranches de 250 g. Ce poids guide la
						découpe et peut varier selon le morceau. Indiquez vos
						préférences de découpe au moment de la demande. Les pièces et
						les sachets se réservent à l’unité.
					</p>
				</section>
				<section>
					<h2>Pourquoi le total est-il estimé ?</h2>
					<p>
						L’astérisque (*) signale les prix TTC mis à jour le{' '}
						{PRICE_DATE}. Les tarifs peuvent évoluer avec les saisons, les
						arrivages et les coûts d’achat. Au retrait, vérifiez le tarif
						affiché en boutique et le poids net après découpe. Vous pouvez
						refuser l’achat sans frais, même après confirmation.{' '}
						<Link href="/cgv">Conditions de réservation et de vente</Link>
					</p>
				</section>
				<section id="produits">
					<h2>D’où viennent les viandes et les volailles ?</h2>
					<p>
						Toutes nos viandes fraîches sont d’origine française et
						proviennent de la région, y compris les volailles. Pour les
						produits surgelés, consultez l’origine indiquée sur
						l’emballage.
					</p>
				</section>
				<section>
					<h2>Où consulter les allergènes ?</h2>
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

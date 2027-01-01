import { BUSINESS_INFO, pageMetadata, PHONE_LINK } from '@/lib/site-seo';
import { PRICE_DATE, POULTRY_PRICE_DATE } from '@/lib/shop-prices';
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
						Tout le monde peut estimer son panier. La boutique autorise la
						réservation en ligne au cas par cas pour les clients qu’elle
						connaît.
					</p>
					<ol className="my-3 list-decimal space-y-2 pl-5 text-muted-foreground">
						<li>
							Créez votre <Link href="/auth">compte B Market</Link> et
							validez votre adresse via le lien reçu par e-mail.
						</li>
						<li>
							Au comptoir, indiquez cette adresse à l’équipe. Elle
							vérifie vos coordonnées et peut alors autoriser votre
							compte à réserver.
						</li>
					</ol>
					<p>
						Une question ? Appelez le{' '}
						<a href={PHONE_LINK}>{BUSINESS_INFO.phone}</a>.
					</p>
				</section>
				<section>
					<h2>Comment fonctionne le retrait en boutique ?</h2>
					<p>
						Une fois le service activé, connectez-vous, choisissez vos{' '}
						<Link href="/products">produits</Link> et envoyez votre
						demande depuis le panier. La boutique vérifie le stock et vous
						confirme la préparation par e-mail. Dès réception de l’avis de
						retrait, venez en boutique pendant les{' '}
						<Link href="/contact#horaires">heures d’ouverture</Link>. Vous
						décidez de l’achat et réglez sur place. Il n’y a pas de
						livraison.
					</p>
				</section>
				<section>
					<h2>Comment réserver un poulet rôti ?</h2>
					<p>
						Le panier permet de réserver des volailles crues. Pour un
						poulet rôti, consultez la{' '}
						<Link href="/rotisserie">rôtisserie</Link>. Ce service est
						séparé du panier. Réservez le jour même au comptoir ou par
						téléphone. Si la boutique ouvre les réservations en ligne, les
						clients autorisés peuvent choisir leur heure de retrait.
					</p>
				</section>
				<section>
					<h2>Que se passe-t-il si un produit manque ?</h2>
					<p>
						La boutique vous prévient par e-mail et met la préparation en
						pause. Dans{' '}
						<Link href="/order-history">mes réservations</Link>, vous
						pouvez comparer le morceau demandé et celui que propose le
						boucher, les quantités, les prix et les totaux estimés.
					</p>
					<p className="mt-3">
						Vous pouvez accepter le remplacement, garder uniquement les
						autres articles disponibles ou tout annuler. S’il ne reste
						aucun autre article, vous pouvez accepter le remplacement ou
						annuler. Sans produit disponible ni proposition, la boutique
						annule la demande.
					</p>
				</section>
				<section>
					<h2>Peut-on réserver moins d’un kilo ?</h2>
					<p>
						Pour les découpes, oui, dès 250 g et par tranches de 250 g. Le
						poulet entier, le poulet fermier et la pintade fermière se
						réservent à la pièce. Sélectionnez directement le nombre
						souhaité dans le panier. Les sachets, sacs et paquets se
						réservent aussi à l’unité.
					</p>
				</section>
				<section>
					<h2>Pourquoi le total est-il estimé ?</h2>
					<p>
						L’astérisque (*) indique les tarifs TTC confirmés par la
						boutique le {PRICE_DATE}, ou le {POULTRY_PRICE_DATE} pour les
						volailles entières crues à la pièce. Les tarifs peuvent
						évoluer avec les saisons, les arrivages et les coûts d’achat.
						Au retrait, vérifiez le tarif affiché en boutique et, pour les
						articles au kilo, le poids net après découpe. Vous pouvez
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
						Avant de réserver une préparation, appelez le{' '}
						<a href={PHONE_LINK}>{BUSINESS_INFO.phone}</a> pour connaître
						sa composition. Vérifiez les informations écrites sur le lot
						en boutique avant l’achat. L’absence de mention en ligne ne
						garantit jamais l’absence d’allergènes.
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

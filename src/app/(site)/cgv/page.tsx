import { CGV_DATE, getLegalDetails } from '@/lib/legal';
import { BUSINESS_INFO, pageMetadata } from '@/lib/site-seo';
import Link from 'next/link';
import {
	LegalDocument,
	Mediation,
	ShopContact,
} from '../mentions-legales/legal-document';

export const dynamic = 'force-dynamic';

const title = 'Conditions de réservation et de vente';
export const metadata = pageMetadata(
	'/cgv',
	title,
	'Comment réserver sans engagement chez B Market, connaître le prix au poids, retirer vos produits à Fontaine et exercer vos garanties.',
);

export default function ConditionsPage() {
	const { producerId } = getLegalDetails();
	const version = new Intl.DateTimeFormat('fr-FR', {
		dateStyle: 'long',
		timeZone: 'UTC',
	}).format(new Date(CGV_DATE));

	return (
		<LegalDocument
			title={title}
			intro="La réservation est gratuite et sans obligation d’achat. Vous décidez sur place des produits que vous achetez et vous réglez en boutique.">
			<p className="text-sm">
				Version du <time dateTime={CGV_DATE}>{version}</time>
			</p>
			<section>
				<h2>La boutique</h2>
				<p>
					Ces conditions s’adressent aux particuliers qui utilisent le site
					de B Market pour demander une mise de côté en vue d’un achat en
					magasin. La société {BUSINESS_INFO.legalName}, immatriculée sous
					le numéro {BUSINESS_INFO.rcs}, assure ce service en français.
				</p>
				<ShopContact />
				{producerId && (
					<p className="mt-3">Identifiant unique REP — {producerId}</p>
				)}
				<p className="mt-3">
					Le formulaire <Link href="/events">traiteur et événements</Link>{' '}
					permet uniquement de demander un devis. Les conditions d’une
					prestation éventuelle sont précisées dans ce devis.
				</p>
			</section>
			<section>
				<h2>Demander une réservation</h2>
				<p>
					Le catalogue, l’estimation du panier et les achats en boutique
					sont accessibles à tous. La mise de côté en ligne est réservée
					aux clients connus de l’équipe, après vérification de leur
					adresse e-mail et activation individuelle par la boutique. Vous
					pouvez en faire la demande au comptoir. La boutique peut retirer
					cet accès, notamment en cas de réservations non retirées. Vous
					conservez le suivi de vos demandes en cours et la possibilité d’y
					répondre.
				</p>
				<ol className="list-decimal space-y-3 pl-5">
					<li>
						Choisissez vos <Link href="/products">produits</Link> et leurs
						quantités. Les articles au kilo se réservent à partir de 250
						g, par tranches de 250 g. Le poulet entier, le poulet fermier
						et la pintade fermière sont vendus à la pièce. Choisissez le
						nombre de volailles, de sachets, de sacs ou de paquets
						souhaité dans le panier. Connectez-vous à votre compte
						autorisé.
					</li>
					<li>
						Vérifiez le panier, les réductions éventuelles, le montant
						estimé et vos coordonnées. Corrigez-les si nécessaire, puis
						indiquez avoir lu ces conditions et envoyez votre demande.
					</li>
					<li>
						Retrouvez la référence et le suivi dans votre{' '}
						<Link href="/order-history">historique</Link>.
						L’enregistrement de la demande ne garantit pas la
						disponibilité des articles. La boutique vous prévient par
						e-mail à la confirmation, dès que la réservation est prête et
						en cas d’annulation. Attendez l’avis de retrait avant de vous
						déplacer.
					</li>
				</ol>
				<h3 className="font-semibold">Si un article manque</h3>
				<p>
					Si un article manque, la boutique suspend la préparation et vous
					prévient par e-mail. Elle peut proposer un autre morceau ou une
					autre découpe. Votre compte affiche la proposition, sa quantité,
					son prix unitaire et le total estimé pour chaque choix.
				</p>
				<p className="mt-3">
					Vous pouvez accepter le remplacement proposé, garder uniquement
					les autres articles disponibles ou annuler toute la demande sans
					frais. L’équipe attend votre accord avant de confirmer la
					sélection révisée. Si aucun produit n’est disponible et qu’aucun
					remplacement n’est proposé, la boutique annule la demande et vous
					prévient par e-mail.
				</p>
				<p className="mt-3">
					Vous pouvez annuler une demande en attente depuis l’historique.
					Pour modifier votre sélection ou annuler après confirmation,
					contactez la boutique. Vous restez libre de renoncer à l’achat
					sans frais jusqu’à la vente en magasin.
				</p>
			</section>
			<section>
				<h2>Poulets rôtis du jour</h2>
				<p>
					La <Link href="/rotisserie">rôtisserie</Link> se réserve
					séparément pour le jour même. Les ventes et les réservations en
					boutique, par téléphone et en ligne partagent le même stock. Le
					site affiche la quantité disponible au dernier relevé. La
					boutique indique l’heure du premier retrait et la limite par
					compte. Lorsque la boutique ouvre la réservation en ligne,
					celle-ci est confirmée dès son enregistrement, dans la limite du
					stock restant. Vous recevez une confirmation et un avis de fin de
					cuisson par e-mail.
				</p>
				<p>
					Retrouvez votre réservation sur la page Rôtisserie. Si vous ne
					pouvez pas venir, annulez-la sur cette page avant retrait ou
					appelez la boutique. La réservation reste sans obligation
					d’achat. Le prix indiqué est une estimation par pièce.
				</p>
			</section>
			<section>
				<h2>Prix et retrait à Fontaine</h2>
				<p>
					Les prix en ligne sont indicatifs, en euros TTC par unité de
					vente. Ils peuvent varier selon les saisons, les arrivages et les
					coûts d’approvisionnement. Le panier tient compte des quantités
					demandées et du code promotionnel validé. Le tarif du jour
					s’applique au retrait. Pour les articles vendus au kilo, le poids
					demandé guide la découpe et le poids net réellement pesé
					détermine le montant. Pour les articles vendus à l’unité, le
					montant dépend du nombre de pièces ou de conditionnements.
					L’équipe vous indique le prix avant votre décision. Vous pouvez
					refuser tout ou partie des produits sans frais, notamment si le
					poids ou le tarif diffère de l’estimation.
				</p>
				<p>
					Le retrait a lieu au {BUSINESS_INFO.address}. Pour une
					réservation du panier, attendez l’avis de retrait et
					présentez-vous pendant les heures d’ouverture. Pour la
					rôtisserie, respectez l’heure de retrait choisie. Il n’y a ni
					frais de retrait ni livraison à domicile par ce service. Vérifiez
					les produits proposés, leur origine, leur composition, les
					allergènes, les quantités, les remises et le total TTC avant de
					décider de l’achat. Aucun remplacement ne vous est imposé.
				</p>
				<p>
					La vente est conclue et payée à la caisse, par carte bancaire ou
					en espèces dans les limites légales. Aucun paiement ni acompte
					n’est demandé sur le site. Le droit de rétractation de quatorze
					jours prévu pour les ventes à distance ne s’applique pas à cet
					achat en magasin. Vos garanties légales demeurent.
				</p>
			</section>
			<section>
				<h2>Informations alimentaires et conservation</h2>
				<p>
					Les informations peuvent changer selon le lot ou la préparation.
					En cas de doute, demandez à l’équipe les informations écrites sur
					les ingrédients, les allergènes et l’origine avant votre achat.
					L’absence de mention sur le site ne signifie pas qu’un produit
					est exempt d’allergènes.
				</p>
				<p>
					Respectez la chaîne du froid, les consignes de conservation et la
					date limite indiquée. Si un produit vous paraît impropre à la
					consommation, ne le consommez pas. Prévenez la boutique et
					conservez si possible le justificatif d’achat et l’étiquette du
					lot.
				</p>
			</section>
			<section
				className="rounded-lg border border-foreground/30 p-5 sm:p-7"
				id="garanties">
				<h2>Garanties légales</h2>
				<p>
					Pour exercer vos droits, contactez directement le vendeur{' '}
					{BUSINESS_INFO.legalName}.
				</p>
				<ShopContact />
				<p className="mt-3">
					<strong>Conformité.</strong> Le vendeur répond des défauts
					présents à la remise du produit qui se manifestent dans les deux
					ans. En principe, vous avez seulement à établir le défaut. La
					présomption d’antériorité peut être écartée par preuve contraire
					ou si elle est incompatible avec la nature du bien ou du défaut.
					Ce délai légal ne prolonge pas la durée de conservation des
					aliments.
				</p>
				<p>
					La mise en conformité, par réparation ou remplacement selon ce
					que permet le produit, est gratuite. Elle doit intervenir dans
					les trente jours de votre demande et sans inconvénient majeur. La
					garantie est suspendue pendant l’immobilisation du bien. Une
					réparation la prolonge de six mois. Si le vendeur remplace le
					bien alors que vous aviez choisi la réparation, un nouveau délai
					de garantie court.
				</p>
				<p>
					En cas de refus, de dépassement de ce délai, d’inconvénient
					majeur ou d’échec de la mise en conformité, vous pouvez demander
					une réduction du prix ou, sauf défaut mineur, rendre le bien
					contre remboursement. Un défaut suffisamment grave ouvre
					immédiatement ces recours. Un vendeur faisant obstacle à la
					garantie de mauvaise foi risque une amende civile allant jusqu’à
					300 000 €, voire 10 % de son chiffre d’affaires annuel moyen.
				</p>
				<p>
					<strong>Vices cachés.</strong> Si un défaut caché lors de la
					vente rend le produit impropre à son usage ou en diminue
					fortement l’utilité, vous disposez de deux ans après sa
					découverte pour agir. Vous pouvez conserver le produit avec une
					réduction du prix ou le restituer contre remboursement intégral.
				</p>
				<p className="text-sm">
					Articles L. 217-1 à L. 217-32 et L. 241-5 du Code de la
					consommation, articles 1641 à 1649 du Code civil.{' '}
					<a href="https://www.legifrance.gouv.fr/eli/decret/2022/6/29/2022-946/jo/texte">
						Consulter le texte réglementaire sur les garanties
					</a>
					.
				</p>
			</section>
			<Mediation />
			<section>
				<h2>Données personnelles</h2>
				<p>
					Retrouvez les{' '}
					<Link href="/mentions-legales">mentions légales</Link> et la{' '}
					<Link href="/politique-confidentialite">
						politique de confidentialité
					</Link>{' '}
					pour connaître l’utilisation de vos coordonnées et exercer vos
					droits.
				</p>
			</section>
		</LegalDocument>
	);
}

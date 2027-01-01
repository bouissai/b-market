import { AudiencePreference } from '@/components/site/audience';
import { getLegalDetails } from '@/lib/legal';
import { BUSINESS_INFO, pageMetadata } from '@/lib/site-seo';
import Link from 'next/link';
import { LegalDocument, ShopContact } from '../mentions-legales/legal-document';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata(
	'/politique-confidentialite',
	'Politique de confidentialité',
	'Compte, réservation, contact et devis chez B Market. Découvrez les données utilisées, les durées de conservation, les cookies et vos droits.',
);

export default function PolitiqueConfidentialitePage() {
	const { transfers, dpo } = getLegalDetails();

	return (
		<LegalDocument
			title="Politique de confidentialité"
			intro={
				<>
					La société {BUSINESS_INFO.legalName}, qui exploite B Market, est
					responsable du traitement de vos données personnelles sur ce
					site.
				</>
			}>
			<ShopContact />
			{dpo && (
				<p className="mt-3">
					Contact du délégué à la protection des données — {dpo}
				</p>
			)}
			<section>
				<h2>Vos demandes et devis</h2>
				<p>
					Nous utilisons votre nom, votre adresse électronique, votre
					téléphone si vous le fournissez et le contenu du message pour
					vous répondre. Le traitement d’une question générale relève de
					notre intérêt légitime à renseigner nos clients. Pour un devis,
					nous utilisons aussi les informations sur l’événement. Ce
					traitement repose sur les démarches précontractuelles que vous
					nous demandez.
				</p>
				<p>
					Les messages sont transmis à la boutique par la messagerie IONOS.
					Leur conservation est limitée au traitement de la demande et au
					suivi des échanges, sous réserve d’une vente ou d’un litige.
					Évitez d’inclure des informations médicales ou les coordonnées
					d’autres personnes dans un message.
				</p>
			</section>
			<section>
				<h2>Votre compte et vos réservations</h2>
				<p>
					La gestion du compte repose sur l’exécution du service auquel
					vous souscrivez en vous inscrivant. Nous utilisons vos nom,
					prénom et adresse électronique. Nous conservons une empreinte de
					votre mot de passe. Le téléphone est facultatif à l’inscription.
					Les liens personnels de vérification ou de réinitialisation
					expirent après 24 heures et ne sont utilisables qu’une fois. Les
					nouveaux mots de passe exigent au moins 15 caractères. Pour les
					clients dont le mot de passe est plus court, un code à usage
					unique envoyé par e-mail est valable dix minutes.
				</p>
				<p>
					Pour les administrateurs, la première association d’une
					application d’authentification exige aussi une confirmation par
					e-mail. Chaque connexion nécessite un code temporaire de
					l’application. Nous conservons la clé de vérification chiffrée et
					les empreintes des codes de secours pendant la durée des droits
					administrateur. Une nouvelle association validée remplace la clé
					et tous les codes précédents. Une association en attente expire
					après dix minutes.
				</p>
				<p>
					Pour limiter les préparations non retirées, la boutique
					enregistre sur le compte si la réservation en ligne est
					autorisée. Cette décision est prise par l’équipe au titre de son
					intérêt légitime à limiter les pertes de denrées. Une
					modification de vos coordonnées nécessite une nouvelle
					vérification au comptoir. Vous pouvez demander à l’équipe de
					revoir cette décision.
				</p>
				<p>
					Dans le cadre des démarches précontractuelles de réservation,
					nous utilisons vos coordonnées, les articles du panier, les
					quantités, les tarifs, les remises, vos indications de découpe et
					l’état de la réservation, les indisponibilités et votre choix en
					cas de rupture. Ces données permettent de vérifier les
					disponibilités, de vous joindre et d’organiser le retrait. Nous
					vous adressons un accusé de réception, une demande d’accord en
					cas de rupture partielle et un courriel lors de la confirmation,
					de la mise à disposition ou de l’annulation de votre réservation.
					Le site ne recueille aucune donnée de carte bancaire.
				</p>
				<p>
					Pour la rôtisserie, nous enregistrons la quantité, le créneau de
					retrait, le canal de réservation, le nom et, si fourni, le numéro
					de téléphone. Seule la boutique a accès à la liste des retraits.
					L’affichage en vitrine ne contient aucune coordonnée. Les lignes
					de rôtisserie datant de plus de sept jours sont supprimées lors
					de la prochaine ouverture ou mise à jour d’un service.
				</p>
				<p>
					Nous conservons les informations du compte et son historique
					jusqu’à la clôture du compte. Pour le fermer, écrivez à la
					boutique. Les données encore nécessaires pour régler un litige
					peuvent être conservées jusqu’à sa résolution et l’expiration des
					délais de recours. Les pièces comptables liées à un achat sont
					conservées dix ans après la clôture de l’exercice, au titre de
					nos obligations légales.
				</p>
				<p>
					Les champs obligatoires sont nécessaires au traitement de votre
					demande. Si vous ne les renseignez pas, vous pouvez toujours
					consulter le catalogue et vous rendre en magasin. Nous
					n’utilisons pas ces coordonnées pour la prospection. Hors
					exécution d’un contrat en cours, tout démarchage téléphonique
					exige votre accord préalable.
				</p>
			</section>
			<section id="cookies">
				<h2>Cookies, panier et sécurité</h2>
				<p>
					Le site utilise des cookies techniques pour l’authentification,
					le retour à la page demandée et la protection des formulaires.
					Les clients restent connectés pendant sept jours au maximum.
					Pour les administrateurs, la session dure huit heures par défaut
					ou sept jours si vous cochez « Se souvenir de moi » sur un
					appareil personnel. La déconnexion met fin à la session.
				</p>
				<p>
					Sans connexion, le panier est enregistré dans votre navigateur.
					Il expire trente jours après sa dernière modification. Une fois
					connecté, vous pouvez retrouver le panier enregistré sur votre
					compte jusqu’à ce que vous le vidiez ou envoyiez votre demande.
				</p>
				<p>
					Ces traceurs sont indispensables au service demandé et sont
					exemptés de consentement préalable. Vous pouvez effacer les
					données du site dans votre navigateur. Les bloquer peut empêcher
					la connexion ou la mémorisation du panier. Le site ne dépose
					aucun traceur publicitaire ou de mesure d’audience.
				</p>
				<p>
					Dans notre intérêt légitime à protéger le site et les comptes,
					nous limitons les tentatives répétées. Lorsqu’une adresse IP est
					disponible, un identifiant calculé à partir de celle-ci permet de
					compter les requêtes en mémoire pendant quinze minutes au
					maximum. Un compteur par compte limite aussi les essais de
					connexion et les demandes de gestion des droits administrateur
					sur des périodes de quinze minutes. Pour les droits accordés ou
					retirés, nous enregistrons la date, l’action et les identifiants
					internes des deux comptes concernés.
				</p>
			</section>
			<section id="audience">
				<h2>Fréquentation du site</h2>
				<p>
					Pour améliorer le site, B Market mesure dans son intérêt légitime
					les visites, les rubriques consultées, le type d’appareil et la
					provenance générale des visites. Les adresses des pages
					d’origine, les recherches et les données de compte ne sont pas
					collectées par ce compteur. Il fonctionne sur le serveur de B
					Market, sans cookie de mesure ni partage publicitaire.
				</p>
				<p>
					Une clé temporaire calculée à partir de l’adresse IP sert à
					estimer le nombre de visiteurs et de visites. Elle reste en
					mémoire et change chaque jour à Paris. Seuls les totaux
					statistiques sont enregistrés pour un an. Une visite prend fin
					après trente minutes d’inactivité ou à minuit.
				</p>
				<p>
					Vous pouvez vous opposer à cette mesure. Le refus est conservé
					dans ce navigateur jusqu’à son retrait ou l’effacement des
					données du site. Les signaux de refus de suivi DNT et GPC sont
					également pris en compte.
				</p>
				<AudiencePreference />
			</section>
			<section id="destinataires">
				<h2>Qui reçoit vos données&nbsp;?</h2>
				<p>
					Seules les personnes habilitées de la boutique et les
					prestataires techniques d’hébergement, de messagerie et de
					maintenance y accèdent pour leurs missions. Les autorités peuvent
					obtenir les données qu’une obligation légale impose de
					communiquer. Les{' '}
					<Link href="/mentions-legales#hebergement">
						mentions légales
					</Link>{' '}
					détaillent l’hébergement.
				</p>
				{transfers && <p className="whitespace-pre-line">{transfers}</p>}
				<p>
					Vous pouvez nous demander les lieux de traitement et une copie
					des garanties applicables en cas de transfert hors de l’Espace
					économique européen. La page de contact peut consulter les
					horaires de l’établissement via Google Maps. La requête est
					envoyée par notre serveur sans transmettre votre adresse IP ou
					vos coordonnées à Google. Consultez les{' '}
					<a href="https://www.google.com/help/terms_maps/">
						conditions de Google Maps
					</a>{' '}
					et les{' '}
					<a href="https://policies.google.com/privacy?hl=fr">
						règles de confidentialité de Google
					</a>
					. Si vous suivez un lien vers une carte, un avis ou un réseau
					social, le site externe applique ses propres règles de
					confidentialité.
				</p>
			</section>
			<section id="droits">
				<h2>Exercer vos droits</h2>
				<p>
					Un export du profil, du panier et des réservations est disponible
					dans <Link href="/account-infos">votre compte</Link>. Vous pouvez
					demander l’accès à vos données, leur rectification, leur
					effacement ou la limitation de leur utilisation, dans les
					conditions prévues par le RGPD. Vous pouvez vous opposer aux
					traitements fondés sur notre intérêt légitime pour des raisons
					tenant à votre situation. La portabilité s’applique aux données
					que vous avez fournies lorsque le traitement est automatisé et
					repose sur un contrat ou votre consentement. Vous pouvez aussi
					définir des directives relatives au sort de vos données après
					votre décès.
				</p>
				<p>
					Écrivez-nous par courriel ou par courrier en indiquant le droit
					que vous souhaitez exercer et l’adresse électronique concernée.
					En cas de doute raisonnable, nous pourrons vous demander de
					confirmer votre identité.
				</p>
				<ShopContact />
				<p className="mt-3">
					Le délai de réponse est d’un mois. Si le nombre ou la complexité
					des demandes justifie une prolongation de deux mois au plus, nous
					vous en informerons dans le premier mois. Vous pouvez{' '}
					<a href="https://www.cnil.fr/fr/adresser-une-plainte">
						adresser une réclamation à la CNIL
					</a>
					.
				</p>
			</section>
		</LegalDocument>
	);
}

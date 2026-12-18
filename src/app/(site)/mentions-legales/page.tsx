import { getLegalDetails } from '@/lib/legal';
import { BUSINESS_INFO, SITE_URL, pageMetadata } from '@/lib/site-seo';
import Link from 'next/link';
import { LegalDocument, Mediation, ShopContact } from './legal-document';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata(
	'/mentions-legales',
	'Mentions légales',
	'Éditeur, hébergement, coordonnées et médiation de B Market, boucherie exploitée par la SARL IMENE à Fontaine.',
);

export default function MentionsLegalesPage() {
	const { director, editor, qualification, producerId, host, storage } =
		getLegalDetails();

	return (
		<LegalDocument
			title="Mentions légales"
			intro={
				<>
					La société {BUSINESS_INFO.legalName} édite le site{' '}
					{new URL(SITE_URL).hostname} et exploite la boucherie{' '}
					{BUSINESS_INFO.name} à Fontaine.
				</>
			}>
			<section>
				<h2>Éditeur et siège social</h2>
				<p>
					IMENE, société à responsabilité limitée au capital de{' '}
					{BUSINESS_INFO.capital}, exerce sous l’enseigne{' '}
					{BUSINESS_INFO.alternateName}.
				</p>
				<ShopContact />
				<dl className="mt-5 grid gap-x-6 sm:grid-cols-2 sm:gap-y-1 [&_dt]:font-semibold [&_dt]:max-sm:mt-2">
					<dt>RCS de Grenoble et SIREN</dt>
					<dd>{BUSINESS_INFO.siren}</dd>
					<dt>SIRET du siège</dt>
					<dd>{BUSINESS_INFO.siret}</dd>
					<dt>TVA intracommunautaire</dt>
					<dd>{BUSINESS_INFO.vatNumber}</dd>
					<dt>Code APE</dt>
					<dd>{BUSINESS_INFO.ape}</dd>
					<dt>Direction de la publication</dt>
					<dd>{director}</dd>
					{editor && (
						<>
							<dt>Responsable de la rédaction</dt>
							<dd>{editor}</dd>
						</>
					)}
					{producerId && (
						<>
							<dt>Identifiant unique REP</dt>
							<dd>{producerId}</dd>
						</>
					)}
				</dl>
				<p className="mt-3">
					<a href="https://annuaire-entreprises.data.gouv.fr/entreprise/493898803">
						Consulter la fiche de la société au registre national des
						entreprises
					</a>
				</p>
			</section>
			<section>
				<h2>Activité de boucherie</h2>
				<p>
					La préparation de produits frais de boucherie est une activité
					réglementée par l’
					<a href="https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000047362238">
						article L. 121-1 du Code de l’artisanat
					</a>
					. Consultez les{' '}
					<a href="https://entreprendre.service-public.gouv.fr/vosdroits/F39051">
						règles d’exercice du métier de boucher
					</a>
					.
				</p>
				<p>
					{qualification ||
						'Le diplôme professionnel a été obtenu en France.'}
				</p>
			</section>
			<section id="hebergement">
				<h2>Hébergement et stockage</h2>
				{host ? (
					<p>
						{host.website ? (
							<a href={host.website}>{host.name}</a>
						) : (
							host.name
						)}{' '}
						héberge le site et sa base de données sur un serveur privé
						virtuel. Son siège se situe au {host.address}. Vous pouvez
						joindre l’hébergeur au {host.phone}.
					</p>
				) : (
					<p>
						Les coordonnées de l’hébergeur ne sont pas encore publiées.
						Pour signaler un problème technique, écrivez à{' '}
						<a href={`mailto:${BUSINESS_INFO.email}`}>
							{BUSINESS_INFO.email}
						</a>
						.
					</p>
				)}
				<p>
					IONOS SARL assure aussi la messagerie de la boutique. B Market
					utilise <a href="https://cloudinary.com/tou">Cloudinary</a> pour
					stocker et distribuer les photos du catalogue et des recettes.
				</p>
				{storage && <p className="whitespace-pre-line">{storage}</p>}
			</section>
			<Mediation />
			<section>
				<h2>Utilisation du site</h2>
				<p>
					Les visuels de couverture et de rayons ont été générés par
					intelligence artificielle. La photo du comptoir a été retouchée.
					La découpe et l’aspect des produits en boutique peuvent varier.
				</p>
				<p>
					Avant de réutiliser un texte, une photographie ou un logo
					protégé, demandez l’autorisation du titulaire des droits, sauf
					exception prévue par la loi.
				</p>
				<p>
					Consultez les{' '}
					<Link href="/cgv">conditions de réservation et de vente</Link> et
					la{' '}
					<Link href="/politique-confidentialite">
						politique de confidentialité
					</Link>
					.
				</p>
			</section>
		</LegalDocument>
	);
}

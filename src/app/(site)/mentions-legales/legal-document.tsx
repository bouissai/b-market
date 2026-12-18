import { getLegalDetails } from '@/lib/legal';
import { BUSINESS_INFO, PHONE_LINK } from '@/lib/site-seo';
import type { ReactNode } from 'react';

export function LegalDocument({
	title,
	intro,
	children,
}: {
	title: string;
	intro: ReactNode;
	children: ReactNode;
}) {
	return (
		<article className="mx-auto max-w-3xl break-words px-5 py-12 leading-7 text-foreground sm:px-8 sm:py-16 print:text-black [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:leading-tight [&_p+p]:mt-3 [&_section]:mt-9 [&_section]:scroll-mt-28">
			<h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
				{title}
			</h1>
			<p className="mt-5 text-lg">{intro}</p>
			{children}
		</article>
	);
}

export function ShopContact() {
	return (
		<address className="mt-3 not-italic">
			{BUSINESS_INFO.legalName}, {BUSINESS_INFO.address}, France
			<br />
			<a href={PHONE_LINK}>{BUSINESS_INFO.phone}</a> ou{' '}
			<a href={`mailto:${BUSINESS_INFO.email}`}>{BUSINESS_INFO.email}</a>
		</address>
	);
}

export function Mediation() {
	const { mediator } = getLegalDetails();
	return (
		<section id="mediation">
			<h2>Réclamation et médiation</h2>
			<p>
				Adressez votre réclamation à la boutique par courriel ou par
				courrier. Indiquez la date de votre achat et, si vous l’avez, votre
				numéro de réservation.
			</p>
			<ShopContact />
			<p className="mt-3">
				Si la réponse ne vous satisfait pas ou si vous restez sans réponse
				pendant deux mois, vous pouvez saisir gratuitement le médiateur de
				la consommation compétent dans l’année suivant votre réclamation
				écrite. Vous conservez le droit de saisir la juridiction compétente.
			</p>
			{mediator ? (
				<address className="mt-3 not-italic">
					{mediator.name}, {mediator.address}
					<br />
					<a href={mediator.website}>{mediator.website}</a>
				</address>
			) : (
				<p>
					Les coordonnées du médiateur ne sont pas encore publiées. Vous
					pouvez les demander à la boutique et consulter les{' '}
					<a href="https://www.economie.gouv.fr/mediation-conso/vous-etes-un-consommateur/quel-mediateur-saisir">
						démarches de médiation
					</a>
					.
				</p>
			)}
		</section>
	);
}

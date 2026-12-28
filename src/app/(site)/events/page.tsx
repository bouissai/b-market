import ContactFormEvent from '@/components/site/events/contact-form-events';
import { BUSINESS_INFO, pageMetadata, PHONE_LINK } from '@/lib/site-seo';
import Image from 'next/image';
import Link from 'next/link';

export const metadata = pageMetadata(
	'/events',
	'Traiteur halal et événements près de Grenoble',
	'Mariage, repas de famille ou réception à Grenoble et Fontaine. Choisissez vos viandes et demandez un devis personnalisé à la boucherie B Market.',
	'/images/experiences.webp',
);

export default function EventsPage() {
	return (
		<div className="shop-width grid lg:grid-cols-2 items-start gap-10 lg:gap-16 py-12 md:py-20">
			<div className="space-y-6">
				<h1 className="shop-heading">Vos repas de fête</h1>
				<p className="leading-relaxed text-lg">
					Mariage, repas de famille, fête religieuse ou réception
					d’entreprise près de Grenoble ? Notre équipe vous conseille sur
					les morceaux, les quantités et la découpe.
				</p>
				<Image
					loading="eager"
					src="/images/experiences.webp"
					width={1600}
					height={893}
					alt="Préparations ficelées pour les fêtes au comptoir de la boucherie Bouissa"
					sizes="(max-width:1024px) 90vw, 45vw"
					className="rounded-lg w-full"
				/>
				<h2 className="text-xl font-bold">Préparer votre demande</h2>
				<p className="leading-relaxed">
					Indiquez le nombre de convives, la date si vous la connaissez et
					les préparations qui vous intéressent. La boutique de Fontaine
					vous recontactera pour préciser votre devis. L’envoi du
					formulaire ne vous engage pas.
				</p>
				<div className="flex flex-wrap gap-6">
					<a className="shop-link" href={PHONE_LINK}>
						{BUSINESS_INFO.phone}
					</a>
					<Link className="shop-link" href="/recipes?tab=events">
						Idées de recettes
					</Link>
				</div>
			</div>
			<section id="contact">
				<ContactFormEvent />
			</section>
		</div>
	);
}

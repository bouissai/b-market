import { ContactForm } from '@/components/site/contact/contact-form';
import { OpeningWeek } from '@/components/site/contact/opening-week';
import {
	BUSINESS_INFO,
	MAP_LINK,
	ACCESS_LINK,
	pageMetadata,
	PHONE_LINK,
} from '@/lib/site-seo';
import { Navigation, Mail, Phone } from 'lucide-react';

export const metadata = pageMetadata(
	'/contact',
	'Boucherie Bouissa à Fontaine · Horaires et accès',
	'Retrouvez B Market au 39 bis avenue du Vercors à Fontaine. Horaires, itinéraire, téléphone et formulaire de contact de votre boucherie près de Grenoble.',
);

export default function ContactPage() {
	return (
		<div className="shop-width grid gap-10 lg:grid-cols-2 py-12 md:py-20">
			<div className="space-y-7">
				<h1 className="shop-heading">Nous contacter</h1>
				<p className="max-w-md leading-relaxed">
					Un conseil de cuisson, une découpe particulière ou une question
					sur votre retrait ? Contactez Hassan Bouissa et son équipe à la
					boucherie B Market, à Fontaine.
				</p>
				<div className="grid gap-3 justify-items-start">
					<a href={PHONE_LINK} className="shop-link">
						<Phone size={18} />
						{BUSINESS_INFO.phone}
					</a>
					<a href={'mailto:' + BUSINESS_INFO.email} className="shop-link">
						<Mail size={18} />
						{BUSINESS_INFO.email}
					</a>
				</div>
				<OpeningWeek initial={new Date().toISOString()} />
				<div>
					<p className="font-bold mb-4">{BUSINESS_INFO.address}</p>
					<a
						className="shop-button"
						href={MAP_LINK}
						target="_blank"
						rel="noopener noreferrer">
						<Navigation size={18} />
						Itinéraire sur Google Maps
					</a>
					<a
						href={ACCESS_LINK}
						className="block mt-4 text-sm underline underline-offset-4"
						target="_blank"
						rel="noopener noreferrer">
						Accessibilité de la boutique sur Acceslibre
					</a>
				</div>
			</div>
			<ContactForm />
		</div>
	);
}

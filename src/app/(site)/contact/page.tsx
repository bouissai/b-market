import { ContactForm } from '@/components/site/contact/contact-form';
import { OpeningStatus } from '@/components/site/opening-status';
import {
	BUSINESS_INFO,
	MAP_LINK,
	pageMetadata,
	PHONE_LINK,
} from '@/lib/site-seo';
import { Navigation, Mail, Phone } from 'lucide-react';

export const metadata = pageMetadata(
	'/contact',
	'Horaires et accès à la boucherie de Fontaine',
	'Retrouvez B Market au 39 bis avenue du Vercors à Fontaine. Horaires, itinéraire, téléphone et formulaire de contact de votre boucherie près de Grenoble.',
);

export default function ContactPage() {
	return (
		<div className="shop-width grid gap-10 lg:grid-cols-2 py-12 md:py-20">
			<div className="space-y-7">
				<h1 className="shop-heading">Nous contacter</h1>
				<p className="max-w-md leading-relaxed">
					Un conseil de cuisson, une découpe particulière ou une question
					sur votre retrait ? Contactez nos bouchers à Fontaine.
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
				<section id="horaires" className="space-y-3">
					<h2 className="text-xl font-bold">Horaires habituels</h2>
					<OpeningStatus initial={new Date().toISOString()} />
					<p>
						Du mardi au dimanche de 9 h à 13 h et de 15 h à 19 h 30.
						<br />
						Fermé le lundi. Les jours fériés, appelez avant de venir.
					</p>
				</section>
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
				</div>
			</div>
			<ContactForm />
		</div>
	);
}

import type { Metadata } from 'next';

export const SITE_URL = 'https://bmarket.fr';

export const BUSINESS_INFO = {
	name: 'B Market',
	legalName: 'SARL IMENE',
	alternateName: 'BOUISSA MARKET',
	siren: '493 898 803',
	siret: '493 898 803 00025',
	vatNumber: 'FR81493898803',
	rcs: '493 898 803 R.C.S. Grenoble',
	capital: '100 100,00 EUR',
	ape: '10.11Z',
	address: '39 bis Avenue du Vercors, 38600 Fontaine',
	streetAddress: '39 bis Avenue du Vercors',
	postalCode: '38600',
	addressLocality: 'Fontaine',
	addressRegion: 'Isère',
	addressCountry: 'FR',
	phone: '04 38 86 15 65',
	email: 'contact@bmarket.fr',
};

export const PUBLIC_ROUTES = [
	'/',
	'/products',
	'/recipes',
	'/events',
	'/contact',
	'/faq',
	'/cgv',
	'/mentions-legales',
	'/politique-confidentialite',
];

export const PHONE_LINK = 'tel:+33438861565';
export const MAP_LINK =
	'https://www.google.com/maps/search/?api=1&query=' +
	encodeURIComponent(BUSINESS_INFO.name + ' ' + BUSINESS_INFO.address);

export const HOURS = [
	{ opens: '09:00', closes: '13:00' },
	{ opens: '15:00', closes: '19:30' },
];
export const DAYS = [
	'Tuesday',
	'Wednesday',
	'Thursday',
	'Friday',
	'Saturday',
	'Sunday',
];
export const SOCIAL_LINKS = [
	'https://www.instagram.com/bmarket_38/',
	'https://www.facebook.com/boucherieimene/',
];

export function pageMetadata(
	path: string,
	title: string,
	description: string,
	image = '/images/cote-de-boeuf.webp',
): Metadata {
	const images = [image];
	return {
		title,
		description,
		alternates: { canonical: path },
		openGraph: {
			type: 'website',
			siteName: BUSINESS_INFO.name,
			locale: 'fr_FR',
			url: path,
			title,
			description,
			images,
		},
		twitter: { card: 'summary_large_image', title, description, images },
		robots: { index: true, follow: true, 'max-image-preview': 'large' },
	};
}

export const localBusiness = {
	'@context': 'https://schema.org',
	'@type': 'GroceryStore',
	'@id': SITE_URL + '/#boutique',
	name: BUSINESS_INFO.name,
	legalName: BUSINESS_INFO.legalName,
	alternateName: BUSINESS_INFO.alternateName,
	url: SITE_URL,
	image: SITE_URL + '/images/viandes.png',
	logo: SITE_URL + '/images/logo_bmarket.png',
	description:
		'Boucherie halal à Fontaine près de Grenoble. Découpe à la demande, préparations maison, épicerie et retrait en boutique.',
	telephone: PHONE_LINK.slice(4),
	email: BUSINESS_INFO.email,
	address: {
		'@type': 'PostalAddress',
		streetAddress: BUSINESS_INFO.streetAddress,
		postalCode: BUSINESS_INFO.postalCode,
		addressLocality: BUSINESS_INFO.addressLocality,
		addressRegion: BUSINESS_INFO.addressRegion,
		addressCountry: BUSINESS_INFO.addressCountry,
	},
	areaServed: ['Fontaine', 'Grenoble'],
	openingHoursSpecification: HOURS.map(period => ({
		'@type': 'OpeningHoursSpecification',
		dayOfWeek: DAYS,
		...period,
	})),
	hasMap: MAP_LINK,
	sameAs: SOCIAL_LINKS,
};

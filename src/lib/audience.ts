export const sections = {
	home: 'Accueil',
	products: 'Catalogue et rayons',
	product: 'Fiches produits',
	recipes: 'Recettes',
	recipe: 'Fiches recettes',
	events: 'Événements',
	rotisserie: 'Rôtisserie',
	contact: 'Contact et horaires',
	faq: 'Questions fréquentes',
	checkout: 'Panier',
	confirmation: 'Confirmation de réservation',
};
export const origins = {
	direct: 'Accès direct ou inconnu',
	google: 'Google',
	search: 'Autres moteurs',
	social: 'Réseaux sociaux',
	other: 'Autres sites',
};
export const devices = {
	mobile: 'Mobile et tablette',
	desktop: 'Ordinateur et autres',
};
export type Section = keyof typeof sections;

export function sectionOf(path: string): Section | null {
	if (path === '/') return 'home';
	if (/^\/products\/[^/]+$/.test(path)) return 'product';
	if (/^\/recipes\/[^/]+$/.test(path)) return 'recipe';
	const key = path.slice(1);
	if (
		[
			'products',
			'recipes',
			'events',
			'rotisserie',
			'contact',
			'faq',
			'checkout',
			'confirmation',
		].includes(key)
	)
		return key as Section;
	return null;
}
export function originOf(value: string): keyof typeof origins {
	if (!value) return 'direct';
	try {
		const host = new URL(value).hostname.toLowerCase();
		if (/(^|\.)bmarket\.fr$/.test(host)) return 'direct';
		if (/(^|\.)google\.(com|[a-z]{2}|co\.uk)$/.test(host)) return 'google';
		if (
			/(^|\.)(bing|duckduckgo|ecosia|qwant|yahoo)\.(com|org|fr)$/.test(host)
		)
			return 'search';
		if (
			/(^|\.)(instagram|facebook|tiktok|youtube|messenger|linkedin|x|whatsapp)\.com$/.test(
				host,
			) ||
			host === 't.co' ||
			host === 'wa.me'
		)
			return 'social';
		return 'other';
	} catch {
		return 'direct';
	}
}

export function eligibleTraffic(h: Headers) {
	const agent = h.get('user-agent') ?? '';
	return (
		!!agent &&
		!/(bot\b|crawler|spider|lighthouse|headless|preview|prerender|curl\/|wget\/|python-requests)/i.test(
			agent,
		) &&
		h.get('dnt') !== '1' &&
		h.get('sec-gpc') !== '1' &&
		!h.get('purpose')?.includes('prefetch')
	);
}
export function counters(
	input: { page: Section; source: keyof typeof origins },
	agent: string,
	minute: number,
	last?: number,
) {
	const metrics = ['views', 'page.' + input.page];
	if (last === undefined) metrics.push('people');
	if (last === undefined || minute - last >= 30)
		metrics.push(
			'visits',
			'source.' + input.source,
			'device.' +
				(/Android|Mobile|iPhone|iPad/i.test(agent) ? 'mobile' : 'desktop'),
		);
	return metrics;
}

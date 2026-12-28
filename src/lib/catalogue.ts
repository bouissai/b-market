// Les anciens intitulés restent utilisables dans la recherche et l’assistant.
const aliases = new Map([
	['Bifteck haché', 'steak haché'],
	['Côte d’agneau', 'côtelettes d’agneau'],
	['Rumsteck de bœuf', 'rumsteack'],
	['Piment doux', 'paprika'],
	['Ail semoule', 'ail granulé'],
	['Aile de poulet', 'ailes de poulet'],
	['Pilon de poulet', 'pilons de poulet'],
	['Escalopes de poulet', 'escalope poulet'],
	['Graines de nigelle', 'grain nigelle'],
	['Épices tex-mex', 'texmex'],
	['Tortillas 25 cm', 'feuilles de tortillas 25cm'],
	['Tortillas 30 cm', 'feuilles de tortillas 30cm'],
	['Couscous 5 kg', 'couscous 5kg'],
	['Semoule 5 kg', 'semoule 5kg'],
]);

export function productSearchText(name: string, category: string) {
	return [name, category, aliases.get(name)].filter(Boolean).join(' ');
}

export function imageUrl(value?: string | null) {
	if (
		value &&
		(/^\/images\/[\w.-]+$/.test(value) ||
			/^https:\/\/(?:res\.cloudinary\.com\/[\w-]+\/image\/upload\/|images\.unsplash\.com\/)[^\s\\]+$/.test(
				value,
			))
	)
		return value;
	return '/images/no-img.png';
}

// Une vue du rayon peut montrer une autre découpe que celle de la fiche.
export function isPhotoPending(image: string) {
	return image === '/images/no-img.png' || image.startsWith('/images/rayon-');
}

export function categoryHref(category?: string, page = 1, q = '') {
	const search = new URLSearchParams();
	if (category) search.set('category', category);
	if (q) search.set('q', q);
	if (page > 1) search.set('page', String(page));
	return '/products' + (search.size ? '?' + search.toString() : '');
}

export function productHref(id: string) {
	return '/products/' + encodeURIComponent(id);
}

export function unitPrice(price: number, unit: string) {
	const match = unit.trim().match(/^(\d+(?:[.,]\d+)?)\s*(g|kg|ml|cl|l)$/i);
	if (!match) return null;
	const count = Number(match[1].replace(',', '.'));
	const key = match[2].toLowerCase();
	const factor = key === 'g' || key === 'ml' ? 1000 : key === 'cl' ? 100 : 1;
	if (count <= 0 || count === factor) return null;
	return {
		price: (price * factor) / count,
		unit: key.endsWith('g') ? 'kg' : 'L',
	};
}

export function catalogueParams(
	params: Record<string, string | string[] | undefined>,
) {
	const q = typeof params.q === 'string' ? params.q.trim().slice(0, 80) : '';
	const category =
		typeof params.category === 'string'
			? params.category.trim().slice(0, 100)
			: '';
	const page =
		typeof params.page === 'string' && /^[1-9]\d{0,3}$/.test(params.page)
			? Number(params.page)
			: 1;
	return { q, category, page };
}

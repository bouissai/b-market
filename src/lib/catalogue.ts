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

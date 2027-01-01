export function unitChanged(previous?: string | null, current?: string) {
	return (
		!!previous &&
		previous.toLowerCase().replace(/\s/g, '') !==
			current?.toLowerCase().replace(/\s/g, '')
	);
}

export function isByWeight(unit?: string) {
	return unit?.trim().toLowerCase() === 'kg';
}

// Une volaille entière est pesée. Le client peut ensuite préciser le poids.
export function isWholeBird(name?: string, unit?: string) {
	return (
		isByWeight(unit) &&
		(name === 'Poulet entier' ||
			name === 'Pintade fermière Label Rouge' ||
			name === 'Poulet fermier Label Rouge')
	);
}

export function unitStep(unit?: string) {
	return isByWeight(unit) ? 0.25 : 1;
}

// Le poids initial des volailles entières sert aussi de minimum par pièce.
// Les ajustements restent possibles par quarts de kilo.
export function minimumQuantity(unit?: string, name?: string) {
	return isWholeBird(name, unit) ? 1 : unitStep(unit);
}

export function needsQuantityReview(item: {
	article: { name?: string; unit?: string };
	unitAtAdd?: string | null;
	quantity: number;
}) {
	return (
		unitChanged(item.unitAtAdd, item.article.unit) ||
		!validQuantity(item.quantity, item.article.unit, item.article.name)
	);
}

export function validQuantity(q: number, unit?: string, name?: string) {
	const step = unitStep(unit);
	return (
		q >= minimumQuantity(unit, name) && q <= 99 && Number.isInteger(q / step)
	);
}

const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
export function displayQuantity(q: number, unit?: string) {
	const name = unit?.trim() || 'pièce';
	if (isByWeight(name))
		return q < 1
			? decimal.format(q * 1000) + ' g'
			: decimal.format(q) + ' kg';
	if (name === 'g' || name === 'L') return decimal.format(q) + ' ' + name;
	if (name === 'pièce' || name === 'pièces')
		return decimal.format(q) + (q === 1 ? ' pièce' : ' pièces');
	if (name === 'sac' || name === 'paquet')
		return decimal.format(q) + ' ' + name + (q === 1 ? '' : 's');
	return decimal.format(q) + ' × ' + name;
}

// Une seule règle pour le panier, les bons de préparation et le chiffre d’affaires.
export function lineCents(price: number, quantity: number) {
	return Math.round(Math.round(price * 100) * quantity);
}

export function linePrice(price: number, quantity: number) {
	return lineCents(price, quantity) / 100;
}

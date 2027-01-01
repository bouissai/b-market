import { normalizeWords } from './kitchen';

export const meatOrigin =
	'Nos viandes sont françaises et locales, hors produits surgelés.';
export const poultryOrigin =
	'Nos volailles sont d’origine française et viennent de la région, hors produits surgelés.';

export function originNotice(category: string) {
	const key = normalizeWords(category);
	if (key === 'volaille') return poultryOrigin;
	return !key || ['boeuf', 'veau', 'agneau'].includes(key) ? meatOrigin : null;
}

const rayons = {
	boeuf: {
		title: 'Bœuf halal à Fontaine',
		intro: 'Pour une cuisson rapide, choisissez une entrecôte. Pour un bourguignon, demandez de la macreuse. Pour des keftas, choisissez le bifteck haché.',
		recipe: 'Recettes au bœuf',
	},
	agneau: {
		title: 'Agneau halal à Fontaine',
		intro: 'Le gigot se partage rôti au four. Pour des grillades, choisissez les côtelettes et indiquez le nombre de convives dans votre demande de découpe.',
		recipe: 'Recettes d’agneau',
	},
	veau: {
		title: 'Veau halal à Fontaine',
		intro: 'La côte de veau se cuisine avec son os. Précisez l’épaisseur souhaitée au moment de la réservation ou appelez la boucherie pour un morceau à mijoter.',
		recipe: 'Recettes de veau',
	},
	volaille: {
		title: 'Poulet et volaille halal à Fontaine',
		intro: 'Les poulets entiers et la pintade fermière se réservent à la pièce. Pour les découpes, choisissez le poids par tranches de 250 g.',
		recipe: 'Recettes de volaille',
	},
	epices: {
		title: 'Épices et épicerie à Fontaine',
		intro: 'Les épices se vendent par 100 g. La semoule fine est disponible au poids. Le couscous et la semoule sont aussi proposés en sacs de 5 kg.',
		recipe: 'Cuisiner avec du cumin',
	},
};

export function rayon(name: string) {
	const key = normalizeWords(name);
	const info = Object.hasOwn(rayons, key)
		? rayons[key as keyof typeof rayons]
		: undefined;
	if (!info) return;
	return {
		...info,
		href:
			key === 'epices' ? '/recipes?search=cumin' : '/recipes?viande=' + key,
	};
}

export const rayonName = (name: string) => name.replace(/boeuf/i, 'Bœuf');

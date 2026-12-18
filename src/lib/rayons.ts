import { normalizeWords } from './kitchen';

const rayons = {
	boeuf: {
		title: 'Bœuf halal à Fontaine',
		intro: 'Pour une cuisson rapide, choisissez une entrecôte. Pour un bourguignon, demandez de la macreuse. Vous préparez des keftas ? Retrouvez le steak haché et les épices dans nos recettes.',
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
		intro: 'Réservez un poulet entier à la pièce ou choisissez vos escalopes, ailes et pilons au poids. La boutique peut vous conseiller sur les quantités pour votre repas.',
		recipe: 'Recettes de volaille',
	},
	epices: {
		title: 'Épices et semoule à Fontaine',
		intro: 'Cumin, paprika, ras el hanout et assaisonnement pour kefta accompagnent vos viandes. Retrouvez les dosages et les étapes dans les recettes du boucher.',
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

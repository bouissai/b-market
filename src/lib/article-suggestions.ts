import { z } from 'zod';
import { articleKey, articlePrice } from './article-admin';
import { normalizeWords } from './kitchen';
import { shopPrices } from './shop-prices';

type Cut = [
	id: string,
	name: string,
	rayon: 'Bœuf' | 'Agneau' | 'Veau',
	price: number,
	description: string,
];

// Prix TTC au kilo. Grille communiquée par la boutique.
const cuts: Cut[] = [
	[
		'cote-boeuf',
		'Côte de bœuf avec os',
		'Bœuf',
		shopPrices['Côte de bœuf avec os'],
		'Une pièce à partager au gril. Précisez le nombre de convives pour guider la découpe.',
	],
	[
		'faux-filet',
		'Faux-filet de bœuf',
		'Bœuf',
		shopPrices['Faux-filet de bœuf'],
		'Pour une cuisson à la poêle ou au gril. Indiquez l’épaisseur souhaitée pour vos tranches.',
	],
	[
		'filet-boeuf',
		'Filet de bœuf',
		'Bœuf',
		shopPrices['Filet de bœuf'],
		'À demander en médaillons pour la poêle ou en un seul morceau pour un rôti.',
	],
	[
		'rumsteck',
		'Rumsteck de bœuf',
		'Bœuf',
		shopPrices['Rumsteck de bœuf'],
		'À griller en steak ou à saisir en fines lamelles pour un wok.',
	],
	[
		'paleron',
		'Paleron de bœuf',
		'Bœuf',
		shopPrices['Paleron de bœuf'],
		'Un morceau à braiser en cocotte avec des carottes et des oignons.',
	],
	[
		'jarret-boeuf',
		'Jarret de bœuf',
		'Bœuf',
		shopPrices['Jarret de bœuf'],
		'Pour un pot-au-feu ou une chorba. Prévoyez une cuisson longue dans le bouillon.',
	],
	[
		'epaule-agneau',
		'Épaule d’agneau',
		'Agneau',
		shopPrices['Épaule d’agneau'],
		'À rôtir au four avec des aromates ou à découper en morceaux pour un tajine.',
	],
	[
		'cotes-filet',
		'Côtes filet d’agneau',
		'Agneau',
		shopPrices['Côtes filet d’agneau'],
		'Côtes à griller ou à poêler. Précisez combien de personnes partageront le repas.',
	],
	[
		'jarret-veau',
		'Jarret de veau avec os',
		'Veau',
		shopPrices['Jarret de veau avec os'],
		'Pour un osso buco, demandez des tranches épaisses à faire mijoter.',
	],
	[
		'epaule-veau',
		'Épaule de veau avec os',
		'Veau',
		shopPrices['Épaule de veau avec os'],
		'Une pièce à braiser en cocotte ou à cuisiner en sauté avec des légumes.',
	],
];

// Garder les nouvelles fiches en accord avec le catalogue vérifié.
const cutImages: Record<string, string> = {
	rumsteck: '/images/rumsteck-inac.webp',
	'epaule-veau': '/images/no-img.png',
};

export const suggestions = cuts.map(
	([id, name, rayon, price, description]) => ({
		id,
		name,
		rayon,
		description,
		price,
		image: cutImages[id] ?? `/images/${id}.webp`,
	}),
);

export const choicesInput = z
	.array(
		z
			.object({
				id: z.string().refine(id => suggestions.some(s => s.id === id)),
				price: articlePrice,
			})
			.strict(),
	)
	.min(1)
	.max(suggestions.length)
	.refine(rows => new Set(rows.map(r => r.id)).size === rows.length);

export type Selection = z.infer<typeof choicesInput>;

export function planSuggestions(
	articles: { name: string }[],
	categories: { id: string; name: string }[],
) {
	const existing = new Set(articles.map(a => articleKey(a.name)));
	return suggestions.map(item => {
		const matching = categories.filter(
			c => normalizeWords(c.name) === normalizeWords(item.rayon),
		);
		return {
			...item,
			categoryId: matching.length === 1 ? matching[0].id : null,
			exists: existing.has(articleKey(item.name)),
		};
	});
}

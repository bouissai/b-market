import { z } from 'zod';
import { articleKey, articlePrice } from './article-admin';
import { normalizeWords } from './kitchen';

type Cut = [
	id: string,
	name: string,
	rayon: 'Bœuf' | 'Agneau' | 'Veau' | 'Volaille',
	a: number,
	b: number,
	description: string,
];

// Prix de deux vendeurs en centimes par kg. Méthode et relevés dans docs/tarifs-indicatifs.md.
const cuts: Cut[] = [
	[
		'cote-boeuf',
		'Côte de bœuf avec os',
		'Bœuf',
		2495,
		2699,
		'Une pièce à partager au gril. Précisez le nombre de convives pour guider la découpe.',
	],
	[
		'faux-filet',
		'Faux-filet de bœuf',
		'Bœuf',
		2620,
		3099,
		'Pour une cuisson à la poêle ou au gril. Indiquez l’épaisseur souhaitée pour vos tranches.',
	],
	[
		'filet-boeuf',
		'Filet de bœuf',
		'Bœuf',
		3870,
		5099,
		'À demander en médaillons pour la poêle ou en un seul morceau pour un rôti.',
	],
	[
		'rumsteck',
		'Rumsteck de bœuf',
		'Bœuf',
		3720,
		2999,
		'À griller en steak ou à saisir en fines lamelles pour un wok.',
	],
	[
		'paleron',
		'Paleron de bœuf',
		'Bœuf',
		1745,
		2399,
		'Un morceau à braiser en cocotte avec des carottes et des oignons.',
	],
	[
		'jarret-boeuf',
		'Jarret de bœuf',
		'Bœuf',
		1495,
		1799,
		'Pour un pot-au-feu ou une chorba. Prévoyez une cuisson longue dans le bouillon.',
	],
	[
		'bourguignon',
		'Bœuf pour bourguignon',
		'Bœuf',
		1620,
		1799,
		'Pour un mijoté de bœuf aux légumes. Demandez des morceaux réguliers pour une cuisson homogène.',
	],
	[
		'epaule-agneau',
		'Épaule d’agneau',
		'Agneau',
		1870,
		2499,
		'À rôtir au four avec des aromates ou à découper en morceaux pour un tajine.',
	],
	[
		'souris-agneau',
		'Souris d’agneau',
		'Agneau',
		2370,
		2699,
		'À confire en cocotte. Indiquez le nombre de souris souhaité en plus du poids estimé.',
	],
	[
		'cotes-filet',
		'Côtes filet d’agneau',
		'Agneau',
		2370,
		2599,
		'Côtes à griller ou à poêler. Précisez combien de personnes partageront le repas.',
	],
	[
		'blanquette',
		'Veau pour blanquette',
		'Veau',
		2120,
		2499,
		'Pour une blanquette ou un sauté de veau. Précisez la taille des morceaux à la réservation.',
	],
	[
		'escalope-veau',
		'Escalope de veau',
		'Veau',
		2245,
		2499,
		'À poêler ou à paner chez vous. Indiquez le nombre de tranches souhaité.',
	],
	[
		'jarret-veau',
		'Jarret de veau',
		'Veau',
		1745,
		1799,
		'Pour un osso buco, demandez des tranches épaisses à faire mijoter.',
	],
	[
		'epaule-veau',
		'Épaule de veau',
		'Veau',
		1495,
		1799,
		'Une pièce à braiser en cocotte ou à cuisiner en sauté avec des légumes.',
	],
	[
		'roti-veau',
		'Rôti de veau',
		'Veau',
		2495,
		2899,
		'Pour une cuisson au four. Indiquez le nombre de convives pour adapter la taille du rôti.',
	],
	[
		'cuisse-poulet',
		'Cuisse de poulet',
		'Volaille',
		620,
		799,
		'À cuire au four ou en tajine. Indiquez le nombre de cuisses souhaité en plus du poids.',
	],
	[
		'filet-poulet',
		'Filet de poulet',
		'Volaille',
		1495,
		1699,
		'À préparer en cubes pour les brochettes ou en lanières pour un émincé.',
	],
	[
		'escalope-dinde',
		'Escalope de dinde',
		'Volaille',
		1620,
		1599,
		'Pour la poêle ou les roulés de dinde. Précisez le nombre de tranches souhaité.',
	],
];

export const suggestions = cuts.map(([id, name, rayon, a, b, description]) => ({
	id,
	name,
	rayon,
	description,
	price: Math.round((a + b) / 2) / 100,
}));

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

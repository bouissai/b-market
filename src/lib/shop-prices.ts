import { isByWeight } from './quantities';

// Tarif communiqué par la boucherie, en euros TTC par kg.
// Les noms sont uniques dans le catalogue. Une modification du nom, de
// l’unité ou du montant ne bénéficie pas de la confirmation d’origine.
export const PRICE_DATE = '28/12/2026';
export const shopPrices = {
	// Bœuf
	'Tende de tranche': 24.99,
	'Filet de bœuf': 34.99,
	'Faux-filet de bœuf': 29.99,
	'Rumsteck de bœuf': 25.99,
	'Entrecôte de bœuf': 25.99,
	'Noix d’entrecôte': 25.99,
	'Aloyau à l’os': 28.99,
	'Côte de bœuf avec os': 29.99,
	'Tranche de bœuf': 29.99,
	'Aiguillette baronne': 19.99,
	'Bavette d’aloyau': 19.99,
	'Araignée de bœuf': 19.99,
	'Onglet de bœuf': 22.99,
	'Dessous de palette de bœuf': 24.99,
	'Hampe de bœuf': 19.99,
	'Pièce parée de bœuf': 24.99,
	'Bavette de flanchet': 19.99,
	'Basse côte de bœuf': 18.99,
	Macreuse: 18.99,
	'Jumeau de bœuf': 18.99,
	'Rond de gîte': 22.99,
	'Gîte de bœuf': 19.99,
	'Gîte à la noix': 18.99,
	'Paleron de bœuf': 19.99,
	'Collier de bœuf': 15.99,
	'Jarret de bœuf': 15.99,
	'Poitrine de bœuf': 11.99,
	'Plat de côtes de bœuf': 11.99,
	'Queue de bœuf': 12.99,
	'Bifteck haché': 18.99,
	// Veau
	'Filet de veau': 35.99,
	'Noix de veau': 29.99,
	'Quasi de veau': 29.99,
	'Côte filet de veau': 22.99,
	'Côte de veau': 22.99,
	'Collier de veau': 15.99,
	'Côte découverte de veau': 18.99,
	'Épaule de veau avec os': 16.99,
	'Jarret de veau avec os': 16.99,
	'Poitrine de veau': 17.99,
	// Agneau
	'Gigot d’agneau': 19.99,
	'Gigot raccourci d’agneau': 22.99,
	'Côtes filet d’agneau': 19.99,
	'Côte d’agneau': 19.99,
	'Côte découverte d’agneau': 19.99,
	'Carré d’agneau': 19.99,
	'Épaule d’agneau': 17.99,
	'Épaule d’agneau semi-désossée': 19.99,
	'Collier d’agneau': 17.99,
	'Poitrine d’agneau': 16.99,
	'Selle d’agneau': 19.99,
} as const;

export type PricedItem = {
	name?: string;
	price?: number;
	unit?: string;
};

export function hasShopPrice({ name, price, unit }: PricedItem) {
	return (
		isByWeight(unit) &&
		!!name &&
		Object.hasOwn(shopPrices, name) &&
		shopPrices[name as keyof typeof shopPrices] === price
	);
}

export const DATED_PRICE = `Prix TTC mis à jour le ${PRICE_DATE}.`;
export const ESTIMATED_PRICE =
	'Les prix TTC sont donnés à titre indicatif et ne sont pas à jour.';

export function priceNotice(items: PricedItem[]) {
	if (items.every(hasShopPrice)) return '* ' + DATED_PRICE;
	if (!items.some(hasShopPrice)) return ESTIMATED_PRICE;
	return `* ${DATED_PRICE} Les prix sans étoile sont indicatifs et ne sont pas à jour.`;
}

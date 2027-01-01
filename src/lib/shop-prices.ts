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
	'Foie de bœuf': 7,
	'Merguez de bœuf': 14.99,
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
	'Foie de veau': 22.99,
	'Saucisse de veau': 17.99,
	'Paupiette de veau': 19.99,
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
	'Foie d’agneau': 14.99,
	'Cœur d’agneau': 14.99,
	// Volaille de la région
	'Escalopes de poulet': 10.99,
	'Escalope de dinde': 11.99,
	'Pilon de poulet': 6.99,
	'Aile de poulet': 5.99,
	'Cuisse de poulet': 5.99,
	'Foie de volaille': 8.99,
	'Cuisse de dinde': 8.99,
	'Cuisse de poulet fermier Label Rouge': 11.99,
} as const;

export const POULTRY_PRICE_DATE = '01/01/2027';
export const wholePoultry = {
	'Poulet entier': { unit: 'pièce', price: 5.99 },
	'Poulet fermier Label Rouge': { unit: 'pièce', price: 8.99 },
	'Pintade fermière Label Rouge': { unit: 'pièce', price: 12.99 },
} as const;

// Le prix s'applique à un conditionnement entier, jamais à une fraction.
export const packagedPrices = {
	'Clous de girofle': { unit: '100g', price: 2.99 },
	'Cannelle moulue 100 g': { unit: '100g', price: 2.99 },
	'Graines de nigelle': { unit: '100g', price: 3.5 },
	'Épices tex-mex': { unit: '100g', price: 2.2 },
	'Couscous 5 kg': { unit: '5 kg', price: 14.99 },
	'Semoule 5 kg': { unit: '5 kg', price: 7.99 },
	'Tortillas 30 cm': { unit: 'paquet', price: 4.5 },
	'Tortillas 25 cm': { unit: 'paquet', price: 3.5 },
	'Charbon de bois': { unit: 'sac', price: 6.99 },
	...wholePoultry,
	'Poulet rôti': { unit: 'pièce', price: 11 },
} as const;

export const ROAST_PRICE_CENTS = packagedPrices['Poulet rôti'].price * 100;

export type PricedItem = {
	name?: string;
	price?: number;
	unit?: string;
};

export function hasShopPrice({ name, price, unit }: PricedItem) {
	if (!name) return false;
	if (Object.hasOwn(packagedPrices, name)) {
		const pack = packagedPrices[name as keyof typeof packagedPrices];
		return pack.unit === unit && pack.price === price;
	}
	return (
		isByWeight(unit) &&
		Object.hasOwn(shopPrices, name) &&
		shopPrices[name as keyof typeof shopPrices] === price
	);
}

export const DATED_PRICE = `Prix TTC mis à jour le ${PRICE_DATE}.`;
export const ESTIMATED_PRICE =
	'Les prix TTC sont donnés à titre indicatif et ne sont pas à jour.';

export function datedPrice(item: PricedItem) {
	return item.name && Object.hasOwn(wholePoultry, item.name)
		? 'Prix TTC à la pièce confirmé le ' + POULTRY_PRICE_DATE + '.'
		: DATED_PRICE;
}

export function priceNotice(items: PricedItem[]) {
	const confirmed = items.filter(hasShopPrice);
	if (items.length && !confirmed.length) return ESTIMATED_PRICE;
	const notices = new Set(confirmed.map(datedPrice));
	const date =
		notices.size > 1
			? 'Tarifs TTC du ' +
				PRICE_DATE +
				', volailles entières à la pièce du ' +
				POULTRY_PRICE_DATE +
				'.'
			: confirmed.length
				? datedPrice(confirmed[0])
				: DATED_PRICE;
	return (
		'* ' +
		date +
		(confirmed.length === items.length
			? ''
			: ' Les prix sans étoile sont indicatifs et ne sont pas à jour.')
	);
}

export function pickupPrice(items: { unit?: string }[]) {
	return items.some(item => isByWeight(item.unit))
		? 'Le tarif du jour s’applique au retrait. Seuls les articles au kilo sont facturés selon le poids net.'
		: 'Le tarif du jour s’applique au retrait, selon le nombre d’unités.';
}

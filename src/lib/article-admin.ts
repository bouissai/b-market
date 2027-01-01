import { z } from 'zod';
import { wholePoultry } from './shop-prices';
import { normalizeWords } from './kitchen';

export const articlePrice = z
	.number()
	.positive()
	.max(99999.99)
	.multipleOf(0.01);
export function parsePrice(text: string) {
	const clean = text.trim().replace(',', '.');
	if (!/^\d{1,5}(\.\d{1,2})?$/.test(clean)) return null;
	const price = articlePrice.safeParse(Number(clean));
	return price.success ? price.data : null;
}

export function priceText(value: number) {
	return value.toFixed(2).replace('.', ',');
}

export function cleanUnit(value: string) {
	const u = value.trim().toLowerCase();
	if (/^(pi[eè]ces?|unit[eé]s?)$/.test(u)) return 'pièce';
	if (/^(kg|kilos?|kilogrammes?)$/.test(u)) return 'kg';
	return value.trim();
}

export const productFields = z.object({
	name: z.string().trim().min(1).max(160),
	price: articlePrice,
	unit: z.string().trim().min(1).max(40).transform(cleanUnit),
	image: z.string().max(2048).optional(),
	description: z.string().trim().max(5000).optional(),
});

// Éviter qu’un ancien export au kilo rétablisse les mauvaises unités.
export const articleKey = (name: string) =>
	normalizeWords(name).replace(/\s/g, '') || name.toLowerCase().trim();
const byPiece = new Set(Object.keys(wholePoultry).map(articleKey));
export const poultryUnitMessage =
	'Les volailles entières se vendent à la pièce. Choisissez « pièce » comme unité de vente.';
export function validSaleUnit({ name, unit }: { name: string; unit: string }) {
	return !byPiece.has(articleKey(name)) || cleanUnit(unit) === 'pièce';
}

export const newArticle = productFields
	.extend({ categoryId: z.string().min(1) })
	.strict()
	.refine(validSaleUnit, { message: poultryUnitMessage });
export const articleEdit = productFields
	.partial()
	.extend({
		id: z.string().optional(),
		expectedVersion: z.iso.datetime().optional(),
		categoryName: z.string().trim().min(1).max(160).optional(),
	})
	.strict()
	.refine(
		value =>
			value.name ||
			value.price ||
			value.unit ||
			value.image !== undefined ||
			value.description !== undefined ||
			value.categoryName,
	);

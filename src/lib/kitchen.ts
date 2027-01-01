import { minimumQuantity, unitStep } from '@/lib/quantities';
import type { RecipeCardDto, RecipeIngredientDto } from '@/types/recipe';
import type { ArticleGetDto } from '@/types/article';

export function normalizeWords(s: string) {
	return s
		.toLowerCase()
		.replace(/œ/g, 'oe')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}

export const meats = {
	boeuf: 'Bœuf',
	agneau: 'Agneau',
	volaille: 'Volaille',
	veau: 'Veau',
};
export function meatOf(r: Pick<RecipeCardDto, 'title' | 'tags'>) {
	const terms = normalizeWords([...r.tags, r.title].join(' ')).split(' ');
	if (
		terms.some(t =>
			['poulet', 'volaille', 'dinde', 'pintade', 'canard'].includes(t),
		)
	)
		return 'volaille';
	return (Object.keys(meats) as (keyof typeof meats)[]).find(m =>
		terms.includes(m),
	);
}

export function matchesRecipe(
	r: RecipeCardDto,
	f: {
		search: string;
		viande: string;
		tab: string;
		difficulty: string;
		temps: string;
		featured: string;
		category: string;
	},
) {
	const meat = meatOf(r);
	if (f.viande && f.viande !== meat) return false;
	if (f.tab === 'events' && !r.forEvents) return false;
	if (f.featured === 'true' && !r.featured) return false;
	if (f.category && !f.category.split(',').includes(r.category)) return false;
	if (f.difficulty && !f.difficulty.split(',').includes(r.difficulty))
		return false;
	if (f.temps && r.prepTime + r.cookTime > Number(f.temps)) return false;
	const haystack = normalizeWords(
		[
			r.title,
			r.description,
			r.cuisine ?? '',
			meat ?? '',
			...r.tags,
			...(r.ingredientNames ?? []),
		].join(' '),
	);
	return normalizeWords(f.search.slice(0, 100))
		.split(' ')
		.every(t => haystack.includes(t));
}
export function cookingTime(n: number) {
	if (n < 60) return n + ' min';
	const minutes = n % 60;
	return (
		Math.floor(n / 60) +
		' h' +
		(minutes ? ' ' + String(minutes).padStart(2, '0') : '')
	);
}
export function servingsLabel(n: number) {
	return n + (n === 1 ? ' personne' : ' personnes');
}

const numbers = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
const fractions = new Map([
	[0.5, '½'],
	[0.25, '¼'],
	[0.75, '¾'],
	[1 / 3, '⅓'],
	[2 / 3, '⅔'],
	[0.125, '⅛'],
]);
function amount(n: number) {
	const whole = Math.floor(n);
	const pair = Array.from(fractions).find(
		([v]) => Math.abs(n - whole - v) < 0.00001,
	);
	return pair ? (whole ? whole + ' ' : '') + pair[1] : numbers.format(n);
}
function weight(g: number) {
	return g >= 1000
		? numbers.format(g / 1000) + ' kg'
		: numbers.format(g) + ' g';
}
function parseAmount(text: string) {
	const m = text.trim().match(/^(\d+\/\d+|\d+(?:[,.]\d+)?)\s*(.*)$/);
	if (!m) return;
	const [n, d] = m[1].replace(',', '.').split('/').map(Number);
	const value = d === undefined ? n : n / d;
	if (!Number.isFinite(value) || value <= 0) return;
	return { value, unit: m[2] };
}
function grams(label: string) {
	const data = parseAmount(label);
	if (!data) return;
	const { unit, value } = data;
	if (/^(?:k?g)$/i.test(unit))
		return value * (unit.toLowerCase() === 'kg' ? 1000 : 1);
	const sub = unit.match(
		/^(?:gigots?|poulets?|pièces?) de (\d+(?:[,.]\d+)?\s*k?g)$/i,
	);
	if (sub) return value * (gramsSimple(sub[1]) ?? 0);
}
function gramsSimple(unit: string) {
	const match = unit.trim().match(/^(\d+(?:[.,]\d+)?)?\s*(kg|g)$/i);
	if (match)
		return (
			Number((match[1] || '1').replace(',', '.')) *
			(match[2].toLowerCase() === 'kg' ? 1000 : 1)
		);
}
function weightInPacks(label: string, unit: string) {
	const pack = gramsSimple(unit);
	const need = grams(label);
	return pack && need ? need / pack : undefined;
}

function roundForBasket(quantity: number, unit: string) {
	const step = unitStep(unit);
	return Math.max(1, Math.ceil(quantity / step - 1e-8)) * step;
}

/** Un poids lisible dans la recette est prioritaire sur le nombre de lots saisi. */
export function suggestedQuantity(label: string, unit?: string) {
	if (!unit) return;
	const packs = weightInPacks(label, unit);
	if (packs) return roundForBasket(packs, unit);
}
export function scaleIngredient(label: string, ratio: number) {
	if (ratio === 1 || !Number.isFinite(ratio) || ratio <= 0) return label;
	const need = parseAmount(label);
	if (!need) return label;
	const n = need.value * ratio;
	const g = grams(label);
	if (g !== undefined) {
		if (need.unit.includes(' de ') && Number.isInteger(n)) {
			const [, piece, size] = need.unit.match(/^(.+?)s? de (.+)$/) ?? [];
			if (piece) return n + ' ' + piece + (n > 1 ? 's' : '') + ' de ' + size;
		}
		return weight(g * ratio);
	}
	if (/^litres?$/.test(need.unit))
		return n < 1
			? numbers.format(n * 100) + ' cl'
			: numbers.format(n) + (n >= 2 ? ' litres' : ' litre');
	if (/^\d/.test(need.unit) || /^[-–à]/.test(need.unit)) return label;
	const unit = need.unit.replace(
		/^(branche|bâton|gousse|pot|bouquet|pincée|petit|cuillère)s?\b/,
		(_, s) => s + (n >= 2 ? 's' : ''),
	);
	return (amount(n) + ' ' + unit).trim();
}

function hasShopItem(line: RecipeIngredientDto) {
	return Boolean(
		line.available &&
			line.article &&
			line.cartQuantity &&
			line.cartQuantity > 0,
	);
}

export function remainingIngredients(
	ingredients: RecipeIngredientDto[],
	selectedIds: string[],
) {
	const selected = new Set(selectedIds);
	return ingredients.filter(
		i => !hasShopItem(i) || !selected.has(i.article!.id),
	);
}

export interface Pack {
	article: ArticleGetDto;
	quantity: number;
	needs: string[];
}
export function shoppingList(
	ingredients: RecipeIngredientDto[],
	ratio: number,
): Pack[] {
	const found = new Map<string, Pack>();
	for (const line of ingredients) {
		const a = line.article;
		if (!a || !line.cartQuantity || !hasShopItem(line)) continue;
		const unit = gramsSimple(a.unit);
		const packs = weightInPacks(line.displayQuantity, a.unit);
		// Les quantités de recette sont indicatives. Additionner les besoins avant
		// d’arrondir au quart de kilo ou à l’unité supérieure pour les sachets et pièces.
		const quantity = packs
			? packs * ratio
			: unit && unit <= 100
				? line.cartQuantity
				: line.cartQuantity * ratio;
		const pack = found.get(a.id) ?? {
			article: { ...a, categoryId: '', description: '' },
			quantity: 0,
			needs: [],
		};
		pack.quantity += quantity;
		const need = scaleIngredient(line.displayQuantity, ratio);
		pack.needs.push(a.name === line.name ? need : need + ' · ' + line.name);
		found.set(a.id, pack);
	}
	return Array.from(found.values(), p => {
		return {
			...p,
			quantity: Math.max(
				minimumQuantity(p.article.unit, p.article.name),
				roundForBasket(p.quantity, p.article.unit),
			),
		};
	});
}

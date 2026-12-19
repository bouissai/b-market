import test from 'node:test';
import assert from 'node:assert/strict';
import {
	scaleIngredient,
	shoppingList,
	remainingIngredients,
	matchesRecipe,
	normalizeWords,
	meatOf,
	cookingTime,
	suggestedQuantity,
} from './kitchen';
import {
	unitStep,
	validQuantity,
	displayQuantity,
	linePrice,
	unitChanged,
} from './quantities';
import { cartLine, totals } from './reservation';
import {
	bulkCartItemsSchema,
	recipeIngredientInputSchema,
	recipeStepInputSchema,
	recipeUnitError,
} from './validations/recipe';
import type { RecipeIngredientDto, RecipeCardDto } from '@/types/recipe';

function item(
	displayQuantity: string,
	unit = 'kg',
	id = 'boeuf',
): RecipeIngredientDto {
	return {
		id,
		name: 'Ingrédient',
		displayQuantity,
		position: 1,
		articleId: id,
		cartQuantity: 1,
		available: true,
		article: {
			id,
			name: 'Article',
			unit,
			price: 15.9,
			image: '',
			categoryName: 'Rayon',
		},
	};
}

test('Les seuls produits fractionnables sont ceux au kilo, par quarts', () => {
	for (const unit of ['Kg', ' kg ', 'KG']) {
		assert.equal(unitStep(unit), 0.25);
		for (const q of [0.25, 0.5, 0.75, 1, 1.25, 98.75, 99]) {
			assert.ok(validQuantity(q, unit));
			assert.ok(cartLine.safeParse({ articleId: 'x', quantity: q }).success);
		}
		for (const q of [
			0,
			-1,
			0.01,
			0.3,
			1.1,
			1.5 + 1e-10,
			99.25,
			100,
			Infinity,
			NaN,
		]) {
			assert.equal(validQuantity(q, unit), false);
			assert.equal(
				cartLine.safeParse({ articleId: 'x', quantity: q }).success,
				false,
			);
		}
	}
	for (const unit of ['pièce', '1 kg', '100g', 'sachet', 'g', undefined]) {
		assert.equal(unitStep(unit), 1);
		assert.ok(validQuantity(1, unit));
		assert.equal(validQuantity(0.25, unit), false);
		assert.equal(validQuantity(1.5, unit), false);
	}
	const line = { articleId: 'x', quantity: 0.25 };
	assert.equal(
		bulkCartItemsSchema.safeParse({ items: [line, line] }).success,
		false,
	);
	assert.equal(bulkCartItemsSchema.safeParse({ items: [line] }).success, true);
	assert.equal(displayQuantity(0.25, 'Kg'), '250 g');
	assert.equal(displayQuantity(0.75, 'kg'), '750 g');
	assert.equal(displayQuantity(1.25, 'kg'), '1,25 kg');
	assert.equal(displayQuantity(1, 'pièce'), '1 pièce');
});
test('Les prix sont arrondis par ligne avant remise', () => {
	assert.equal(linePrice(15.9, 0.25), 3.98);
	assert.equal(linePrice(39.9, 0.25), 9.98);
	assert.deepEqual(
		totals(
			[
				{ price: 15.9, quantity: 0.25 },
				{ price: 39.9, quantity: 0.25 },
			],
			0.1,
		),
		{ subtotal: 13.96, reduction: 1.4, total: 12.56 },
	);
});
test('Le panier couvre les besoins cumulés sans fractionner un sachet ni un poulet', () => {
	const single = (label: string, unit = 'kg', ratio = 1) =>
		shoppingList([item(label, unit)], ratio)[0].quantity;
	assert.equal(single('600 g'), 0.75);
	assert.equal(single('750 g'), 0.75);
	assert.equal(single('600 g', 'kg', 0.5), 0.5);
	assert.equal(single('600 g', 'Kg', 0.25), 0.25);
	assert.equal(single('2 pièces de 300 g'), 0.75);
	assert.equal(single('1 gigot de 2 kg', 'kg', 0.5), 1);
	assert.equal(single('1 poulet de 1,5 kg', 'pièce', 0.5), 1);
	assert.equal(single('1,5 kg', 'kg'), 1.5);
	assert.equal(single('1 c. à café', '100g', 3), 1);
	assert.equal(single('101 g', '100g'), 2);
	const list = shoppingList(
		[
			item('310 g'),
			item('180 g'),
			{ ...item('100 g'), available: false },
			{ ...item('10 g'), article: null },
		],
		1,
	);
	assert.equal(list.length, 1);
	assert.equal(list[0].quantity, 0.5);
	assert.equal(list[0].needs.length, 2);
});
test('Les portions conservent les instructions non numériques et les unités françaises', () => {
	assert.equal(scaleIngredient('600 g', 0.5), '300 g');
	assert.equal(scaleIngredient('600 g', 2), '1,2 kg');
	assert.equal(scaleIngredient('1/2 litre', 0.5), '25 cl');
	assert.equal(scaleIngredient('2 gousses', 0.5), '1 gousse');
	assert.equal(scaleIngredient('1 gigot de 2 kg', 2), '2 gigots de 2 kg');
	assert.equal(scaleIngredient('selon votre goût', 0.25), 'selon votre goût');
	assert.equal(scaleIngredient('1 à 2', 2), '1 à 2');
	assert.equal(cookingTime(65), '1 h 05');
});
test('Les recettes se recherchent par viande, durée et ingrédients sans imposer les accents', () => {
	const recipe: RecipeCardDto = {
		id: 'test',
		title: 'Bœuf aux épices',
		description: 'Pour les fêtes',
		image: '',
		category: 'Plat',
		prepTime: 10,
		cookTime: 15,
		servings: 4,
		difficulty: 'facile',
		tags: [],
		featured: true,
		forEvents: true,
		ingredientNames: ['Cumin moulu'],
		ingredientCount: 2,
		availableProductCount: 1,
	};
	const filters = {
		search: 'boeuf epices cumin',
		viande: 'boeuf',
		tab: 'events',
		difficulty: 'facile',
		temps: '25',
		featured: 'true',
		category: 'Plat',
	};
	assert.equal(normalizeWords('CÔTE de bœuf'), 'cote de boeuf');
	assert.ok(matchesRecipe(recipe, filters));
	assert.equal(matchesRecipe(recipe, { ...filters, temps: '24' }), false);
	assert.equal(meatOf({ title: 'Poulet au citron', tags: [] }), 'volaille');
	assert.equal(matchesRecipe(recipe, { ...filters, viande: 'veau' }), false);
});

test('Un changement d’unité sémantique exige un choix de la part du client', () => {
	assert.equal(unitChanged('100g', 'kg'), true);
	assert.equal(unitChanged('kg', 'pièce'), true);
	assert.equal(unitChanged('kg', 'Kg'), false);
	assert.equal(unitChanged('100g', '100 g'), false);
});

test('La prévisualisation de la recette et le panier utilisent les mêmes poids', () => {
	for (const [label, unit, expected] of [
		['600 g', 'kg', 0.75],
		['1,25 kg', 'Kg', 1.25],
		['2 pièces de 300 g', 'kg', 0.75],
		['101 g', '100g', 2],
		['100 g', 'kg', 0.25],
	] as const) {
		assert.equal(suggestedQuantity(label, unit), expected);
		assert.equal(shoppingList([item(label, unit)], 1)[0].quantity, expected);
	}
	assert.equal(suggestedQuantity('4 côtelettes', 'kg'), undefined);
	assert.equal(suggestedQuantity('1 poulet de 1,5 kg', 'pièce'), undefined);
});

test('Un produit lié par la boutique accepte les quarts seulement au kilo', () => {
	const ing = { ...item('4 côtelettes'), cartQuantity: 0.75 };
	assert.equal(recipeIngredientInputSchema.safeParse(ing).success, true);
	assert.equal(
		recipeIngredientInputSchema.safeParse({ ...ing, cartQuantity: 0.45 })
			.success,
		false,
	);
	assert.equal(recipeUnitError([ing], new Map([['boeuf', 'kg']])), null);
	assert.ok(recipeUnitError([ing], new Map([['boeuf', 'pièce']])));
	assert.ok(recipeUnitError([ing], new Map([['boeuf', '100g']])));
	assert.ok(recipeUnitError([ing], new Map()));
	assert.equal(shoppingList([ing], 1)[0].quantity, 0.75);
	assert.equal(shoppingList([ing], 0.5)[0].quantity, 0.5);
});

test('Les anciens exports sans titre restent valides et les titres sont bornés', () => {
	const step = {
		description: 'Mélanger la viande et les épices.',
		position: 1,
	};
	assert.ok(recipeStepInputSchema.safeParse(step).success);
	assert.equal(
		recipeStepInputSchema.parse({ ...step, heading: '  La farce  ' }).heading,
		'La farce',
	);
	assert.equal(
		recipeStepInputSchema.safeParse({ ...step, heading: 'a'.repeat(86) })
			.success,
		false,
	);
});

test('Les ingrédients à prévoir tiennent compte des doublons, des ruptures et des articles retirés', () => {
	const list = [
		item('300 g'),
		item('100 g'),
		item('1 pincée', '100g', 'poivre'),
		{ ...item('1 gousse'), available: false },
		{ ...item('1 litre'), cartQuantity: null },
		{ ...item('2 pièces'), article: null },
	];
	const chosen = shoppingList(list, 1);
	assert.deepEqual(
		chosen.map(pack => pack.quantity),
		[0.5, 1],
	);
	assert.deepEqual(
		remainingIngredients(
			list,
			chosen.map(pack => pack.article.id),
		).map(i => i.displayQuantity),
		['1 gousse', '1 litre', '2 pièces'],
	);
	assert.deepEqual(
		remainingIngredients(list, ['boeuf']).map(i => i.displayQuantity),
		['1 pincée', '1 gousse', '1 litre', '2 pièces'],
	);
	assert.deepEqual(remainingIngredients(list, []), list);
});

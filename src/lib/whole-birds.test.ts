import test from 'node:test';
import assert from 'node:assert/strict';
import { checkoutSummary } from './checkout';
import {
	displayQuantity,
	unitStep,
	validQuantity,
	needsQuantityReview,
} from './quantities';
import { reservationInput } from './reservation';
import { shoppingList } from './kitchen';
import { hasShopPrice, pickupPrice, priceNotice } from './shop-prices';
import { unitPrice } from './catalogue';

const birds = [
	{ id: 'art6', name: 'Poulet entier', unit: 'pièce', price: 5.99 },
	{
		id: 'bouissa-poulet-fermier',
		name: 'Poulet fermier Label Rouge',
		unit: 'pièce',
		price: 8.99,
	},
	{
		id: 'bouissa-pintade-fermiere',
		name: 'Pintade fermière Label Rouge',
		unit: 'pièce',
		price: 12.99,
	},
];

test('Les trois volailles entières ont un prix confirmé à la pièce et un seul compteur entier', () => {
	for (const article of birds) {
		assert.ok(hasShopPrice(article), article.name);
		assert.ok(!hasShopPrice({ ...article, unit: 'kg' }));
		assert.equal(unitPrice(article.price, article.unit), null);
		assert.equal(unitStep(article.unit), 1);
		assert.equal(displayQuantity(1, article.unit), '1 pièce');
		assert.equal(displayQuantity(2, article.unit), '2 pièces');
		for (const q of [-1, 0, 0.25, 0.5, 0.75, 1.25, 1.5, 2.25, 100])
			assert.equal(validQuantity(q, article.unit), false);
		for (const q of [1, 2, 99]) assert.ok(validQuantity(q, article.unit));
	}
	assert.ok(
		hasShopPrice({
			name: 'Cuisse de poulet fermier Label Rouge',
			unit: 'kg',
			price: 11.99,
		}),
	);
	assert.ok(validQuantity(0.25, 'kg'));
	assert.equal(
		checkoutSummary([{ article: birds[0], quantity: 2 }], null).total,
		11.98,
	);
	assert.equal(
		checkoutSummary(
			birds.map(article => ({ article, quantity: 1 })),
			null,
		).total,
		27.97,
	);
});

test('Les anciens poids, même entiers, restent en attente sans modifier le reste du panier', () => {
	for (const article of birds) {
		for (const quantity of [0.25, 1, 1.5, 2, 2.5]) {
			const line = { article, quantity, unitAtAdd: 'kg' };
			assert.ok(needsQuantityReview(line));
			const summary = checkoutSummary(
				[
					line,
					{
						article: {
							name: 'Rumsteck de bœuf',
							unit: 'kg',
							price: 25.99,
						},
						quantity: 0.5,
					},
				],
				null,
			);
			assert.ok(summary.review);
			assert.equal(summary.total, 13);
		}
		assert.ok(
			!needsQuantityReview({ article, quantity: 2, unitAtAdd: 'pièce' }),
		);
	}
});

test('Une recette de poulet de 1,5 kg ajoute une volaille entière et arrondit les pièces au supérieur', () => {
	const article = birds[0];
	for (const [ratio, want] of [
		[0.25, 1],
		[1, 1],
		[1.5, 2],
		[2, 2],
	]) {
		const [line] = shoppingList(
			[
				{
					id: 'ing',
					name: article.name,
					articleId: article.id,
					article: { ...article, image: '', categoryName: 'Volaille' },
					available: true,
					displayQuantity: '1 poulet de 1,5 kg',
					cartQuantity: 1,
					position: 1,
				},
			],
			ratio,
		);
		assert.equal(line.quantity, want);
	}
});

test('La réservation envoie la quantité une seule fois et rejette un ancien décompte séparé', () => {
	const request = {
		orderItems: [{ articleId: 'art6', quantity: 2 }],
		total: 11.98,
		termsRead: true,
		termsVersion: 'v',
		promoCode: null,
	};
	const schema = reservationInput('v');
	assert.ok(schema.safeParse(request).success);
	assert.ok(
		!schema.safeParse({
			...request,
			birds: [{ articleId: 'art6', count: 1 }],
		}).success,
	);
	assert.ok(!schema.safeParse({ ...request, canReserve: true }).success);
});

test('Le récapitulatif distingue les unités et les poids dans un panier mixte', () => {
	assert.doesNotMatch(pickupPrice(birds), /poids|pesée/);
	const mixed = [
		...birds,
		{ name: 'Merguez de bœuf', unit: 'kg', price: 14.99 },
	];
	assert.match(pickupPrice(mixed), /articles au kilo/);
	assert.match(priceNotice(mixed), /28\/12\/2026.*01\/01\/2027/);
	assert.match(priceNotice(birds), /à la pièce confirmé le 01\/01\/2027/);
});

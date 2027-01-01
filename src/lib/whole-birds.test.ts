import test from 'node:test';
import assert from 'node:assert/strict';
import { checkoutSummary } from './checkout';
import {
	minimumQuantity,
	validQuantity,
	needsQuantityReview,
} from './quantities';
import { birdInstructions, reservationInput } from './reservation';
import { shoppingList } from './kitchen';

const whole = { id: 'p', name: 'Poulet entier', unit: 'kg', price: 5.99 };
const two = {
	articleId: 'p',
	quantity: 2.5,
	nameAtOrder: whole.name,
	unit: 'kg',
};
const count = { articleId: 'p', count: 2 };

test('Poids minimum des volailles entières, sans modifier les découpes ni le rôti vendu à la pièce', () => {
	for (const name of [
		whole.name,
		'Pintade fermière Label Rouge',
		'Poulet fermier Label Rouge',
	]) {
		assert.equal(minimumQuantity(' KG ', name), 1);
		for (const q of [0, 0.25, 0.5, 0.75, 1.1, 99.25])
			assert.equal(validQuantity(q, 'kg', name), false);
		for (const q of [1, 1.25, 1.5, 2.25, 99])
			assert.ok(validQuantity(q, 'kg', name));
	}
	assert.ok(validQuantity(0.25, 'kg', 'Cuisse de poulet fermier Label Rouge'));
	assert.ok(!validQuantity(1.25, 'pièce', 'Poulet rôti'));
});

test('Les anciens paniers restent corrigeables sans facturer 250 g de poulet entier', () => {
	const line = { article: whole, quantity: 0.25 };
	assert.ok(needsQuantityReview(line));
	const before = checkoutSummary([line], null);
	assert.ok(before.review);
	assert.equal(before.total, 0);
	const after = checkoutSummary([{ ...line, quantity: 1 }], null);
	assert.equal(after.review, false);
	assert.equal(after.total, 5.99);
});

test('La réduction des portions ne propose jamais une fraction de volaille entière', () => {
	const result = shoppingList(
		[
			{
				id: 'ing',
				name: whole.name,
				articleId: 'p',
				article: { ...whole, image: '', categoryName: 'Volaille' },
				available: true,
				displayQuantity: '1 poulet de 1,5 kg',
				cartQuantity: 1.5,
				position: 1,
			},
		],
		0.25,
	);
	assert.equal(result[0].quantity, 1);
});

test('Les consignes de préparation exigent un nombre entier compatible pour chaque volaille, sans doublons', () => {
	assert.equal(birdInstructions([two], [count]), 'Poulet entier × 2');
	assert.equal(birdInstructions([two]), null);
	assert.equal(birdInstructions([two], [count, count]), null);
	assert.equal(
		birdInstructions([two], [{ ...count, articleId: 'autre' }]),
		null,
	);
	const pintade = {
		...two,
		articleId: 'v',
		nameAtOrder: 'Pintade fermière Label Rouge',
	};
	assert.equal(
		birdInstructions([two, pintade], [count, { articleId: 'v', count: 1 }]),
		'Poulet entier × 2\nPintade fermière Label Rouge × 1',
	);
	assert.equal(
		birdInstructions([{ ...two, nameAtOrder: 'Filet de bœuf' }]),
		'',
	);
	for (const n of [-1, 0, 1.25, 3])
		assert.equal(birdInstructions([two], [{ ...count, count: n }]), null);
	const request = {
		orderItems: [{ articleId: 'p', quantity: 2.5 }],
		total: 14.98,
		termsRead: true,
		termsVersion: 'v',
		promoCode: null,
		birds: [count],
	};
	const schema = reservationInput('v');
	assert.ok(schema.safeParse(request).success);
	assert.ok(
		!schema.safeParse({ ...request, birds: [{ ...count, count: 1.25 }] })
			.success,
	);
	assert.ok(!schema.safeParse({ ...request, canReserve: true }).success);
});

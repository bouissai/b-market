import test from 'node:test';
import assert from 'node:assert/strict';
import {
	adminOrderInput,
	cancelInput,
	cartLines,
	editOrderInput,
	orderNumber,
	promoInput,
	reservationInput,
	sameCart,
	totals,
	validPromo,
} from './reservation';

const items = [
	{ articleId: 'a', quantity: 1 },
	{ articleId: 'b', quantity: 2 },
];
const order = {
	orderItems: items,
	promoCode: null,
	termsRead: true,
	termsVersion: 'v2',
	total: 14.5,
};
const parse = (overrides: object) =>
	reservationInput('v2').safeParse({ ...order, ...overrides }).success;

test('réservation liée à la session et à la version des conditions lues', () => {
	assert.equal(parse({}), true);
	for (const change of [
		{ termsRead: false },
		{ termsVersion: 'v1' },
		{ termsRead: undefined },
		{ userId: 'other' },
		{ status: 'COMPLETED' },
		{ promoCodeId: 'id' },
		{ email: 'tiers@example.org' },
		{ orderItems: [{ ...items[0], price: 0 }] },
		{ total: -1 },
		{ total: Infinity },
		{ orderItems: [] },
		{ orderItems: [items[0], items[0]] },
	])
		assert.equal(parse(change), false);
});

test('les quantités et identifiants sont bornés et le panier correspond à la sélection', () => {
	for (const quantity of [-1, 0, 0.1, 0.125, 1.6, 100, '5'])
		assert.equal(
			cartLines.safeParse([{ articleId: 'a', quantity }]).success,
			false,
		);
	assert.equal(
		cartLines.safeParse(
			Array.from({ length: 101 }, (_, index) => ({
				articleId: String(index),
				quantity: 1,
			})),
		).success,
		false,
	);
	assert.equal(orderNumber.parse('5'), 5);
	for (const id of ['', '01', '-1', '1e2', 'Infinity', '2147483648'])
		assert.equal(orderNumber.safeParse(id).success, false);
	assert.equal(sameCart(items, [...items].reverse()), true);
	assert.equal(sameCart(items, [items[0]]), false);
	assert.equal(
		sameCart(items, [items[0], { articleId: 'b', quantity: 1 }]),
		false,
	);
});

test('seule une annulation sans autre mutation est une action client', () => {
	assert.equal(cancelInput.safeParse({ status: 'CANCELLED' }).success, true);
	assert.equal(
		cancelInput.safeParse({ status: 'CANCELLED', note: '' }).success,
		false,
	);
	assert.equal(cancelInput.safeParse({ status: 'READY' }).success, false);
	assert.equal(editOrderInput.safeParse({ status: 'FAKE' }).success, false);
	assert.equal(
		editOrderInput.safeParse({
			updates: [{ action: 'add', articleId: 'a', quantity: 101 }],
		}).success,
		false,
	);
	assert.equal(
		adminOrderInput.safeParse({
			userId: 'u',
			orderItems: items,
			total: 14.5,
			note: '',
			promoCodeId: null,
		}).success,
		true,
	);
});

test('remises fixes et proportionnelles appliquées au centime, TTC jamais négatif', () => {
	const lines = [
		{ price: 0.1, quantity: 3 },
		{ price: 1.75, quantity: 2 },
	];
	assert.deepEqual(totals(lines), { subtotal: 3.8, reduction: 0, total: 3.8 });
	assert.deepEqual(totals(lines, 0.2), {
		subtotal: 3.8,
		reduction: 0.76,
		total: 3.04,
	});
	assert.deepEqual(totals(lines, 1.5), {
		subtotal: 3.8,
		reduction: 1.5,
		total: 2.3,
	});
	assert.deepEqual(totals(lines, 5), {
		subtotal: 3.8,
		reduction: 3.8,
		total: 0,
	});
});

test('promotion active, ouverte et non épuisée', () => {
	const now = new Date(500);
	const valid = {
		startDate: new Date(0),
		endDate: new Date(1000),
		useCount: 2,
		maxUses: 3,
		discount: 0.3,
		active: true,
	};
	assert.equal(validPromo(valid, now), true);
	assert.equal(
		validPromo({ ...valid, maxUses: null, endDate: null }, now),
		true,
	);
	for (const change of [
		{ active: false },
		{ startDate: new Date(501) },
		{ endDate: now },
		{ maxUses: 2 },
		{ maxUses: 0 },
		{ discount: 0 },
		{ discount: Infinity },
	]) {
		assert.equal(validPromo({ ...valid, ...change }, now), false);
	}
	assert.equal(
		promoInput.safeParse({ code: { startsWith: 'A' } }).success,
		false,
	);
});

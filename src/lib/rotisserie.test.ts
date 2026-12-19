import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onlineRoast, staffRoast, stockOf, pickupTimes } from './rotisserie';
import { CGV_VERSION } from './legal';
test('Un poulet réservé puis retiré ne sort qu’une fois du stock', () => {
	const entries = [
		{ qty: 3, state: 'BOOKED' },
		{ qty: 2, state: 'PICKED' },
		{ qty: 10, state: 'CANCELLED' },
	];
	assert.deepEqual(stockOf(8, entries), { left: 3, reserved: 3, picked: 2 });
	entries[0].state = 'PICKED';
	assert.deepEqual(stockOf(8, entries), { left: 3, reserved: 0, picked: 5 });
	entries[0].state = 'CANCELLED';
	assert.equal(stockOf(8, entries).left, 6);
});
test('Les retraits sont proposés après cuisson, hors coupure et avant la fermeture', () => {
	assert.deepEqual(pickupTimes('11:00', '12:00').slice(0, 3), [
		'12:15',
		'15:30',
		'15:45',
	]);
	assert.deepEqual(pickupTimes('18:30', '18:45'), []);
	assert.equal(pickupTimes('11:30', '09:00')[0], '11:30');
});
test('Le site ne peut ni modifier le stock ni choisir une identité client', () => {
	const order = {
		id: crypto.randomUUID(),
		day: '2026-12-19',
		qty: 1,
		pickup: '11:30',
		priceCents: 1200,
		terms: CGV_VERSION,
		action: 'web',
	};
	assert.ok(onlineRoast.safeParse(order).success);
	for (const extra of [
		{ userId: 'X' },
		{ qty: 0 },
		{ qty: 1.5 },
		{ qty: -1 },
		{ action: 'collect' },
		{ pickup: '13:15' },
		{ terms: 'old' },
	])
		assert.equal(
			onlineRoast.safeParse({ ...order, ...extra }).success,
			false,
		);
	assert.equal(staffRoast.safeParse(order).success, false);
});

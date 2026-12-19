import test from 'node:test';
import assert from 'node:assert/strict';
import { checkoutSummary } from './checkout';
import type { CartItem } from '@/types/cart';

const meat: CartItem = {
	article: { id: 'b', price: 15.9, unit: 'kg', name: 'Steak haché' },
	quantity: 0.75,
};
const cumin: CartItem = {
	article: { id: 'c', price: 2.5, unit: '100g', name: 'Cumin' },
	quantity: 1,
};
const promo = { code: 'BON10', discount: 0.1 };

test('Le parcours conserve le total remisé et la validation si les lignes changent seulement de position', () => {
	const first = checkoutSummary([meat, cumin], promo);
	assert.deepEqual(checkoutSummary([cumin, meat], promo), first);
	assert.equal(first.review, false);
	assert.equal(first.subtotal, 14.43);
	assert.equal(first.total, 12.99);
	assert.equal(first.reduction, 1.44);
});
test('Un article modifié dans le tiroir ou une remise modifiée annulent la validation précédente', () => {
	const first = checkoutSummary([meat], promo);
	for (const result of [
		checkoutSummary([], promo),
		checkoutSummary([meat, cumin], promo),
		checkoutSummary([{ ...meat, quantity: 0.5 }], promo),
		checkoutSummary(
			[{ ...meat, article: { ...meat.article, price: 16 } }],
			promo,
		),
		checkoutSummary([meat], null),
		checkoutSummary([meat], { ...promo, code: 'AUTRE' }),
	])
		assert.notEqual(result.version, first.version);
	const changed = checkoutSummary([{ ...meat, unitAtAdd: '100g' }], promo);
	assert.equal(changed.review, true);
	assert.equal(changed.total, 0);
	assert.notEqual(changed.version, first.version);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { summarizePickups } from './sales';
import { calculateDateRanges } from './helpers/dateRangeHelper';
test('Les périodes du tableau de bord couvrent les journées de Paris de 23 h et de 25 h', () => {
	for (const [iso, h] of [
		['2026-03-29T05:30Z', 23],
		['2026-10-25T05:30Z', 25],
	] as const) {
		const { current, previous } = calculateDateRanges(
			'today',
			new Date(iso),
		)!;
		assert.equal(+current.endDate - +current.startDate + 1, h * 3600000);
		assert.equal(+current.startDate - +previous.endDate, 1);
	}
	const range = calculateDateRanges('week', new Date('2026-12-20T23:30:00Z'));
	assert.equal(
		range?.current.startDate.toISOString(),
		'2026-12-20T23:00:00.000Z',
	);
});
test('Les retraits sont valorisés avec les quantités et la remise au centime près', () => {
	const line = (id: string, quantity: number) => ({
		price: 10,
		quantity,
		article: {
			id,
			name: id,
			unit: 'kg',
			category: { name: id },
			image: '',
			price: 10,
		},
	});
	const r = summarizePickups(
		[
			{
				total: 29.99,
				updatedAt: new Date('2026-12-19T23:45Z'),
				items: [line('a', 2), line('b', 1)],
			},
		],
		'week',
	);
	assert.equal(r.averageOrderValue, 29.99);
	assert.equal(r.revenueByPeriod[0].name, 'Dim');
	assert.equal(r.topCategories[0].totalRevenue, 19.99);
	assert.equal(r.topProducts[1].totalRevenue, 10);
	assert.equal(r.topProducts[0].totalQuantity, 2);
});

test('Les quantités vendues sous deux unités sont présentées séparément', () => {
	const article = {
		id: 'a',
		name: 'Agneau',
		price: 12.9,
		image: '',
		unit: 'kg',
		category: { name: 'Agneau' },
	};
	const line = { article, quantity: 1, price: 12.9 };
	const summary = summarizePickups(
		[
			{
				total: 16.13,
				updatedAt: new Date('2026-12-18T15:00Z'),
				items: [
					{ ...line, unitAtOrder: '100g' },
					{ ...line, unitAtOrder: 'kg', quantity: 0.25 },
				],
			},
		],
		'today',
	);
	assert.equal(summary.topProducts.length, 2);
	assert.equal(summary.topProducts[0].unit, '100g');
	assert.equal(summary.topProducts[1].totalRevenue, 3.23);
	assert.equal(summary.topProducts[1].totalQuantity, 0.25);
});

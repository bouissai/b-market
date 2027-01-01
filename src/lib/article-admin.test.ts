import test from 'node:test';
import assert from 'node:assert/strict';
import {
	articleEdit,
	newArticle,
	validSaleUnit,
	articleKey,
	cleanUnit,
	parsePrice,
	priceText,
} from './article-admin';
import {
	choicesInput,
	planSuggestions,
	suggestions,
} from './article-suggestions';

test('La saisie accepte les centimes français et refuse les montants ambigus', () => {
	for (const value of ['12,90', '12.9', ' 12,9 '])
		assert.equal(parsePrice(value), 12.9);
	for (const value of [
		'',
		'-1',
		'1,002',
		'0',
		'0,000',
		'Infinity',
		'1e2',
		'10,2.1',
		'EUR',
	])
		assert.equal(parsePrice(value), null);
	assert.equal(priceText(12.9), '12,90');
	assert.ok(
		articleEdit.safeParse({
			price: 12.9,
			expectedVersion: new Date().toISOString(),
		}).success,
	);
	for (const value of [
		{},
		{ price: 0 },
		{ price: 1.101 },
		{ price: '12' },
		{ unit: ' ' },
		{ name: '' },
		{ category: { connect: { id: 'test' } } },
	])
		assert.equal(articleEdit.safeParse(value).success, false);
});

test('Les unités et les libellés existants gardent la même signification', () => {
	assert.equal(cleanUnit(' Kg '), 'kg');
	assert.equal(cleanUnit('pieces'), 'pièce');
	assert.equal(cleanUnit('100g'), '100g');
	assert.equal(
		articleKey('Côtes filet d’agneau'),
		articleKey("COTES FILET d'Agneau"),
	);
	assert.equal(articleKey('BŒUF'), articleKey('Boeuf'));
});

test('Les anciennes fiches à prix indicatif ne peuvent plus être publiées par lot', () => {
	for (const id of [
		'blanquette',
		'bourguignon',
		'souris-agneau',
		'escalope-veau',
		'roti-veau',
		'cuisse-poulet',
		'filet-poulet',
		'escalope-dinde',
	]) {
		assert.equal(
			choicesInput.safeParse([{ id, price: 15.99 }]).success,
			false,
		);
	}
});

test('Chaque suggestion a un prix au kilo révisable, un rayon unique et une identité stable', () => {
	const categories = ['Boeuf', 'Veau', 'Volaille', 'Agneau'].map(name => ({
		id: name,
		name,
	}));
	const existing = [{ name: 'FAUX FILET de Boeuf' }];
	const plan = planSuggestions(existing, categories);
	assert.equal(plan.length, 10);
	assert.equal(plan.filter(item => item.exists).length, 1);
	assert.ok(plan.every(item => item.categoryId));
	assert.ok(!plan.some(item => articleKey(item.name).includes('pouletroti')));
	assert.equal(plan.find(item => item.id === 'paleron')?.price, 19.99);
	assert.deepEqual(
		plan
			.filter(item => item.image === '/images/no-img.png')
			.map(item => item.id),
		['epaule-veau'],
	);
	const withPhoto = plan.filter(item => item.image !== '/images/no-img.png');
	assert.equal(
		new Set(withPhoto.map(item => item.image)).size,
		withPhoto.length,
	);
	for (const item of withPhoto) {
		const file = item.id === 'rumsteck' ? 'rumsteck-inac' : item.id;
		assert.equal(item.image, `/images/${file}.webp`);
	}
	assert.ok(planSuggestions([], []).every(item => item.categoryId === null));
	assert.equal(
		planSuggestions([], categories.concat({ id: 'B', name: 'Bœuf' })).find(
			item => item.id === 'paleron',
		)?.categoryId,
		null,
	);
	const rows = suggestions.map(({ id, price }) => ({ id, price }));
	assert.ok(choicesInput.safeParse(rows).success);
	assert.ok(choicesInput.safeParse([{ id: 'paleron', price: 18.75 }]).success);
	for (const bad of [
		[],
		[rows[0], rows[0]],
		[{ id: 'paleron', price: 0 }],
		[{ id: 'inconnu', price: 1 }],
		[{ ...rows[0], name: 'Autre nom' }],
	])
		assert.equal(choicesInput.safeParse(bad).success, false);
});

test('Les anciennes fiches de volailles entières au kilo sont rejetées sans toucher aux découpes', () => {
	for (const name of [
		'Poulet entier',
		'POULET FERMIER LABEL ROUGE',
		'Pintade fermiere Label Rouge',
	]) {
		const input = { name, price: 8.99, categoryId: 'cat3', unit: 'kg' };
		assert.ok(!newArticle.safeParse(input).success);
		assert.equal(newArticle.parse({ ...input, unit: 'piece' }).unit, 'pièce');
		assert.equal(validSaleUnit(input), false);
	}
	assert.ok(
		validSaleUnit({
			name: 'Cuisse de poulet fermier Label Rouge',
			unit: 'kg',
		}),
	);
});

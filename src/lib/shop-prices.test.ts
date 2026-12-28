import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { suggestions } from './article-suggestions';
import { isPhotoPending, productSearchText, unitPrice } from './catalogue';
import { unitStep } from './quantities';
import {
	DATED_PRICE,
	ESTIMATED_PRICE,
	hasShopPrice,
	priceNotice,
	shopPrices,
} from './shop-prices';

test('La grille du 28/12/2026 correspond aux 51 prix importés et aux fiches de démonstration', () => {
	const sql = readFileSync(
		'prisma/migrations/20261228173000_tarifs_bouissa/migration.sql',
		'utf8',
	);
	const demo = readFileSync('prisma/populate.sql', 'utf8');
	const lines = [
		...sql.matchAll(
			/\('[\w-]+', '(Boeuf|Veau|Agneau)', '([^']+)', (\d+\.\d{2}),/g,
		),
	];
	for (const [rayon, count] of Object.entries({
		Boeuf: 30,
		Veau: 10,
		Agneau: 11,
	})) {
		assert.equal(lines.filter(row => row[1] === rayon).length, count);
	}
	assert.deepEqual(
		Object.fromEntries(
			lines.map(([, , name, price]) => [name, Number(price)]),
		),
		shopPrices,
	);
	for (const [name, price] of Object.entries(shopPrices)) {
		assert.ok(demo.includes(`'${name}', 'kg', ${price},`), name);
		assert.equal(hasShopPrice({ name, price, unit: 'kg' }), true);
	}
	const cleanup = readFileSync(
		'prisma/migrations/20261228180000_catalogue_prix_confirmes/migration.sql',
		'utf8',
	);
	const kept = [...cleanup.matchAll(/\('([^']+)', (\d+\.\d{2})\)/g)];
	assert.deepEqual(
		Object.fromEntries(kept.map(([, name, price]) => [name, Number(price)])),
		shopPrices,
	);
	const articles = demo
		.split('INSERT INTO "Article"')
		.slice(1)
		.map(block => block.split(';')[0])
		.join('\n');
	const images = new Map(
		[...articles.matchAll(/'([^']+)', 'kg', [\d.]+, '(\/images\/[^']+)'/g)]
			.filter(([, name]) => Object.hasOwn(shopPrices, name))
			.map(([, name, image]) => [name, image]),
	);
	assert.equal(images.size, 51);
	const dedicated = [...images.values()].filter(
		image => !isPhotoPending(image),
	);
	assert.equal(dedicated.length, 33);
	assert.equal(new Set(dedicated).size, dedicated.length);
	assert.equal(images.get('Quasi de veau'), '/images/no-img.png');
	const review = readFileSync(
		'prisma/migrations/20261228200000_photos_catalogue_verifiees/migration.sql',
		'utf8',
	);
	const removed = [
		...review.matchAll(/\('([^']+)', '(\/images\/[^']+\.webp)'\)/g),
	];
	assert.equal(removed.length, 17);
	for (const [, name] of removed) {
		assert.equal(images.get(name), '/images/no-img.png', name);
	}
	for (const item of suggestions) {
		assert.equal(images.get(item.name), item.image, item.name);
		assert.ok(hasShopPrice({ ...item, unit: 'kg' }), item.name);
	}
});

test('Les 10 références du rayon Épices et les 3 découpes de poulet gardent les tarifs indicatifs de bmarket.fr', () => {
	const seed = readFileSync('prisma/populate.sql', 'utf8');
	const sql = readFileSync(
		'prisma/migrations/20261228203000_epices_volaille_bmarket/migration.sql',
		'utf8',
	);
	const expected: Record<string, [string, number]> = {
		'Ail en poudre': ['100g', 2.5],
		'Ail semoule': ['100g', 2.5],
		'Assaisonnement kefta': ['100g', 4.5],
		'Cannelle moulue 100 g': ['100g', 2.5],
		'Cumin moulu': ['100g', 2.5],
		'Épices pour poulet': ['100g', 4.9],
		'Épices tex-mex': ['100g', 4.5],
		'Mélange Ras el hanout': ['100g', 3.5],
		'Piment doux': ['100g', 4.9],
		'Semoule fine': ['kg', 3.9],
		'Aile de poulet': ['kg', 4.9],
		'Pilon de poulet': ['kg', 3.9],
		'Escalopes de poulet': ['kg', 10.99],
	};
	const rows = [
		...sql.matchAll(
			/\('([\w-]+)', '([^']+)', '(kg|100g)', (\d+\.\d{2}), '(\/images\/[^']+)', '[^']+', '(Épices|Volaille)'\)/g,
		),
	];
	assert.equal(rows.length, 13);
	assert.equal(new Set(rows.map(r => r[2])).size, 13);
	assert.equal(new Set(rows.map(r => r[5])).size, 13);
	assert.equal(
		(seed.match(/, '(?:kg|100g)', \d+\.\d+, '\/images\//g) || []).length,
		64,
	);
	for (const [, id, name, unit, amount, image, category] of rows) {
		const price = Number(amount);
		assert.deepEqual([unit, price], expected[name], name);
		assert.equal(
			category,
			name.endsWith(' de poulet') ? 'Volaille' : 'Épices',
		);
		assert.ok(
			seed.includes(`('${id}', '${name}', '${unit}', ${amount}, '${image}'`),
			name,
		);
		assert.equal(priceNotice([{ name, unit, price }]), ESTIMATED_PRICE);
		assert.equal(unitStep(unit), unit === 'kg' ? 0.25 : 1);
		if (unit === '100g')
			assert.deepEqual(unitPrice(price, unit), {
				price: price * 10,
				unit: 'kg',
			});
		assert.ok(!isPhotoPending(image) && existsSync('public' + image), name);
	}
});

test('Le logo remplace les photos manquantes ou génériques, puis disparaît dès l’ajout d’un cliché', () => {
	assert.equal(isPhotoPending('/images/no-img.png'), true);
	assert.equal(isPhotoPending('/images/rayon-veau.webp'), true);
	assert.equal(isPhotoPending('/images/quasi.webp'), false);
	assert.equal(
		isPhotoPending('https://res.cloudinary.com/demo/image/upload/photo.jpg'),
		false,
	);
});

test('Seul le prix confirmé du morceau et de son unité reçoit une étoile', () => {
	const filet = { name: 'Filet de bœuf', unit: 'kg', price: 34.99 };
	const blanquette = {
		name: 'Épaule de veau pour blanquette',
		unit: 'kg',
		price: 18.99,
	};
	assert.ok(hasShopPrice(filet));
	assert.equal(priceNotice([]), '* ' + DATED_PRICE);
	assert.equal(priceNotice([filet]), '* ' + DATED_PRICE);
	assert.match(priceNotice([filet, blanquette]), /28\/12\/2026.*sans étoile/);
	assert.equal(priceNotice([blanquette]), ESTIMATED_PRICE);
	for (const item of [
		{ ...filet, price: 39.99 },
		{ ...filet, unit: 'pièce' },
		{ ...filet, name: 'Faux-filet de bœuf' },
		{ ...filet, name: 'Filet de veau' },
		{ ...filet, name: 'Escalope de veau', price: 29.99 },
		blanquette,
		{},
	])
		assert.equal(hasShopPrice(item), false);
});

test('Le bifteck et les côtes d’agneau restent accessibles par leurs anciens noms', () => {
	assert.match(productSearchText('Bifteck haché', 'Boeuf'), /steak haché/);
	assert.match(productSearchText('Côte d’agneau', 'Agneau'), /côtelettes/);
});

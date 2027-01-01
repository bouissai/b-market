import { originNotice } from './rayons';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { suggestions } from './article-suggestions';
import { isPhotoPending, productSearchText, unitPrice } from './catalogue';
import { displayQuantity, unitStep, validQuantity } from './quantities';
import {
	DATED_PRICE,
	ESTIMATED_PRICE,
	hasShopPrice,
	priceNotice,
	packagedPrices,
	ROAST_PRICE_CENTS,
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
	const initial = Object.fromEntries(
		lines.map(([, , name, price]) => [name, Number(price)]),
	);
	for (const [name, price] of Object.entries(initial)) {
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
		initial,
	);
	const articles = demo
		.split('INSERT INTO "Article"')
		.slice(1)
		.map(block => block.split(';')[0])
		.join('\n');
	const images = new Map(
		[...articles.matchAll(/'([^']+)', 'kg', [\d.]+, '(\/images\/[^']+)'/g)]
			.filter(([, name]) => Object.hasOwn(initial, name))
			.map(([, name, image]) => [name, image]),
	);
	assert.equal(images.size, 51);
	const dedicated = [...images.values()].filter(
		image => !isPhotoPending(image),
	);
	assert.equal(dedicated.length, 40);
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
	const replacements = readFileSync(
		'prisma/migrations/20270101010000_photos_boeuf_inac/migration.sql',
		'utf8',
	);
	const verified = new Map(
		[
			...replacements.matchAll(
				/\('([^']+)', '(\/images\/[^']+-inac\.webp)'\)/g,
			),
		].map(([, name, image]) => [name, image] as const),
	);
	assert.equal(verified.size, 7);
	for (const [, name] of removed) {
		assert.equal(
			images.get(name),
			verified.get(name) ?? '/images/no-img.png',
			name,
		);
	}
	for (const item of suggestions) {
		assert.equal(images.get(item.name), item.image, item.name);
		assert.ok(hasShopPrice({ ...item, unit: 'kg' }), item.name);
	}
});

test('Les 86 références du panier et les prix du 28 décembre correspondent aux grilles et aux unités', () => {
	const demo = readFileSync('prisma/populate.sql', 'utf8');
	const sql = readFileSync(
		'prisma/migrations/20261228213000_tarifs_region_epicerie/migration.sql',
		'utf8',
	);
	const rows = [
		...demo.matchAll(
			/\('([\w-]+)', '([^']+)', '([^']+)', (\d+\.\d{2}), '(\/images\/[^']+)'/g,
		),
	];
	assert.equal(rows.length, 86);
	assert.equal(new Set(rows.map(r => r[2])).size, 86);
	const units: Record<string, number> = {};
	for (const [, , name, unit] of rows) {
		units[unit] = (units[unit] ?? 0) + 1;
		assert.equal(validQuantity(0.25, unit), unit === 'kg', name);
		assert.equal(validQuantity(1.5, unit), unit === 'kg', name);
		assert.ok(validQuantity(1, unit), name);
	}
	assert.deepEqual(units, {
		kg: 67,
		'100g': 11,
		'5 kg': 2,
		pièce: 3,
		paquet: 2,
		sac: 1,
	});
	const prices = [
		...sql.matchAll(
			/\('([\w-]+)', '([^']+)', '([^']+)', (\d+\.\d{2}), '(\/images\/[^']+)'/g,
		),
	];
	assert.equal(prices.length, 27);
	for (const [, id, name, importedUnit, price, image] of prices) {
		const unit = [
			'art6',
			'bouissa-poulet-fermier',
			'bouissa-pintade-fermiere',
		].includes(id)
			? 'pièce'
			: importedUnit;
		assert.ok(
			demo.includes(`('${id}', '${name}', '${unit}', ${price}, '${image}'`),
			name,
		);
		assert.ok(hasShopPrice({ name, unit, price: Number(price) }), name);
	}
	const indicative = [
		'Ail en poudre',
		'Ail semoule',
		'Assaisonnement kefta',
		'Cumin moulu',
		'Épices pour poulet',
		'Mélange Ras el hanout',
		'Piment doux',
		'Semoule fine',
	];
	for (const [, , name, unit, amount, image] of rows) {
		const item = { name, unit, price: Number(amount) };
		assert.equal(hasShopPrice(item), !indicative.includes(name), name);
		assert.equal(
			hasShopPrice({ ...item, price: item.price + 0.01 }),
			false,
			name,
		);
		assert.equal(
			hasShopPrice({ ...item, unit: unit === 'kg' ? 'pièce' : 'kg' }),
			false,
			name,
		);
		assert.ok(existsSync('public' + image), name);
	}
	assert.equal(Object.keys(shopPrices).length, 66);
	assert.equal(Object.keys(packagedPrices).length, 13);
	assert.equal(ROAST_PRICE_CENTS, 1100);
	assert.ok(hasShopPrice({ name: 'Poulet rôti', price: 11, unit: 'pièce' }));
	assert.ok(!demo.includes("'Poulet rôti', 'pièce'"));
	assert.ok(
		hasShopPrice({ name: 'Poulet entier', price: 5.99, unit: 'pièce' }),
	);
	assert.ok(!hasShopPrice({ name: 'Poulet entier', price: 5.99, unit: 'kg' }));
});
test('Les conditionnements et sachets se vendent entiers, avec prix au kilo si le poids est connu', () => {
	for (const { unit, price } of Object.values(packagedPrices)) {
		assert.equal(unitStep(unit), 1);
		assert.ok(validQuantity(1, unit));
		assert.ok(!validQuantity(0.25, unit));
		const reference = unitPrice(price, unit);
		if (unit === '5 kg')
			assert.deepEqual(reference, { unit: 'kg', price: price / 5 });
		else if (unit === '100g') {
			assert.equal(reference?.unit, 'kg');
			assert.equal(
				Math.round(reference!.price * 100),
				Math.round(price * 100) * 10,
			);
		} else assert.equal(reference, null);
	}
	assert.equal(displayQuantity(1, 'paquet'), '1 paquet');
	assert.equal(displayQuantity(2, 'sac'), '2 sacs');
	assert.equal(displayQuantity(2, '5 kg'), '2 × 5 kg');
});
test('La provenance reste limitée aux rayons boucherie et volaille', () => {
	for (const name of ['', 'Boeuf', 'Bœuf', 'Veau', 'Agneau', 'Volaille']) {
		assert.match(originNotice(name) ?? '', /fran[çc]|France/);
		assert.match(originNotice(name) ?? '', /surgelés/);
	}
	assert.equal(originNotice('Épices'), null);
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

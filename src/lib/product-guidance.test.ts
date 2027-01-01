import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProductGuidance } from '../components/site/products/product-guidance';
import { PHONE_LINK } from './site-seo';
import { DATED_PRICE, ESTIMATED_PRICE } from './shop-prices';

function guidance(
	name: string,
	unit: string,
	price: number,
	categoryName: string,
) {
	return renderToStaticMarkup(
		createElement(ProductGuidance, {
			article: { name, unit, price, categoryName },
		}),
	);
}

test('Pièces au kilo, consigne au retrait et vérification des allergènes', () => {
	for (const [name, price, category] of [
		['Merguez de bœuf', 14.99, 'Boeuf'],
		['Saucisse de veau', 17.99, 'Veau'],
		['Paupiette de veau', 19.99, 'Veau'],
		['Escalopes de poulet', 10.99, 'Volaille'],
	] as const) {
		const html = guidance(name, 'kg', price, category);
		assert.ok(html.includes(DATED_PRICE));
		assert.match(html, /poids net/);
		assert.match(html, /nombre de pièces/);
		assert.match(html, /Découpe ou emballage/);
		assert.match(html, /Retrait/);
		assert.match(html, /[Cc]omposition et allergènes/);
		assert.ok(html.includes(PHONE_LINK));
		assert.match(html, /au comptoir/);
		assert.match(html, /\/faq#retrait/);
	}
});

test('Les volailles entières et l’épicerie ne demandent pas de nombre dans la consigne de découpe', () => {
	const bird = guidance('Poulet entier', 'pièce', 5.99, 'Volaille');
	assert.doesNotMatch(bird, /Découpe ou emballage/);
	assert.doesNotMatch(bird, /poids net|prix au kilo/);
	assert.match(bird, /à la pièce confirmé le 01\/01\/2027/);
	const bulk = guidance('Semoule fine', 'kg', 3.9, 'Épices');
	assert.doesNotMatch(bulk, /Découpe ou emballage/);
	assert.ok(bulk.includes(ESTIMATED_PRICE));
	assert.match(bulk, /poids net/);
	const spice = guidance('Ail en poudre', '100g', 2.5, 'Épices');
	assert.match(spice, /allergènes/);
	assert.doesNotMatch(spice, /poids net|Découpe ou emballage/);
	const bag = guidance('Charbon de bois', 'sac', 6.99, 'Épices');
	assert.doesNotMatch(bag, /allergènes|poids net|Découpe ou emballage/);
	assert.ok(bag.includes(PHONE_LINK));
});

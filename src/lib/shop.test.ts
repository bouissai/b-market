import assert from 'node:assert/strict';
import test from 'node:test';
import {
	categoryHref,
	imageUrl,
	catalogueParams,
	unitPrice,
} from './catalogue';
import { contactMail, contactSchema } from './contact';
import { openingStatus } from './opening-hours';
import { allowedOrigin, clientKey, createLimiter } from './request-policy';
import { localBusiness, PUBLIC_ROUTES, SITE_URL } from './site-seo';

test('La boutique et les liens publics utilisent le domaine canonique et le vrai point de retrait', () => {
	assert.equal(SITE_URL, 'https://bmarket.fr');
	assert.equal(localBusiness.address.addressLocality, 'Fontaine');
	assert.match(localBusiness.logo, /\.png$/);
	assert.ok(PUBLIC_ROUTES.includes('/cgv'));
	assert.ok(
		!PUBLIC_ROUTES.some(path =>
			/^\/(?:auth|api|admin|checkout|order-history)/.test(path),
		),
	);
});

test('Les filtres sont encodés et la pagination est bornée', () => {
	assert.equal(
		categoryHref('Bœuf & veau', 2),
		'/products?category=B%C5%93uf+%26+veau&page=2',
	);
	assert.equal(catalogueParams({ page: '1.1' }).page, 1);
	assert.equal(catalogueParams({ page: '999999999' }).page, 1);
	assert.equal(catalogueParams({ q: 'x'.repeat(90) }).q.length, 80);
	assert.equal(imageUrl('https://autre.example/photo'), '/images/no-img.png');
	assert.equal(imageUrl('javascript:alert(1)'), '/images/no-img.png');
	assert.equal(
		imageUrl('/images/logo_bmarket.png'),
		'/images/logo_bmarket.png',
	);
});

test('Les unités de référence sont indiquées pour les petites quantités', () => {
	assert.deepEqual(unitPrice(2.5, '100 g'), { price: 25, unit: 'kg' });
	assert.deepEqual(unitPrice(3, '0,5 kg'), { price: 6, unit: 'kg' });
	assert.deepEqual(unitPrice(3, '50cl'), { price: 6, unit: 'L' });
	assert.equal(unitPrice(3, 'pièce'), null);
	assert.equal(unitPrice(3, '1 kg'), null);
});

test('Les horaires suivent Paris en été et en hiver, y compris le lundi et la pause', () => {
	const status = (iso: string) => openingStatus(new Date(iso));
	assert.equal(status('2026-12-18T08:00:00Z').open, true);
	assert.equal(status('2026-12-18T12:00:00Z').label, 'Ouvre à 15 h 30');
	assert.equal(status('2026-12-20T18:30:00Z').label, 'Ouvre mardi à 9 h');
	assert.equal(status('2026-12-21T11:00:00Z').open, false);
	assert.equal(status('2026-07-14T07:00:00Z').open, true);
});

test('Un formulaire ne choisit ni destinataire ni en-tête et ses balises restent du texte', () => {
	const input = {
		name: 'Alice',
		email: 'alice@example.org',
		subject: 'Renseignement',
		message: 'Un message <b>client</b>',
	};
	const data = contactSchema.parse(input);
	assert.equal(
		contactSchema.safeParse({ ...input, subject: 'Test\r\nAutre' }).success,
		false,
	);
	assert.equal(
		contactSchema.safeParse({ ...input, to: 'autre@example.org' }).success,
		false,
	);
	assert.equal(
		contactSchema.safeParse({ ...input, message: 'a'.repeat(4001) }).success,
		false,
	);
	assert.equal(
		contactSchema.safeParse({ ...input, html: '<b>test</b>' }).success,
		false,
	);
	const mail = contactMail(data);
	assert.ok(mail.text.includes(input.message));
	assert.match(mail.html, /Un message &lt;b&gt;client&lt;\/b&gt;/);
	assert.doesNotMatch(mail.html, /<b>client/);
	assert.equal(mail.replyTo, input.email);
	const event = {
		name: input.name,
		email: input.email,
		message: input.message,
		eventType: 'family',
		date: '2027-01-03',
		guests: '15',
		phone: '+33611112222',
	};
	assert.equal(contactSchema.safeParse(event).success, true);
	assert.equal(
		contactSchema.safeParse({ ...event, guests: '0' }).success,
		false,
	);
	assert.equal(
		contactSchema.safeParse({ ...event, date: '2027-02-31' }).success,
		false,
	);
});

test('Les écritures exigent une origine exacte et ne font confiance qu’au proxy configuré', () => {
	const headers = new Headers({ origin: SITE_URL, 'x-real-ip': '192.0.2.1' });
	assert.equal(allowedOrigin(headers, SITE_URL), true);
	assert.equal(clientKey(headers, false), 'shared');
	assert.equal(clientKey(headers, true), '192.0.2.1');
	headers.set('sec-fetch-site', 'cross-site');
	assert.equal(allowedOrigin(headers, SITE_URL), false);
	assert.equal(allowedOrigin(new Headers(), SITE_URL), false);
	assert.equal(
		allowedOrigin(
			new Headers({ origin: SITE_URL + '.example.org' }),
			SITE_URL,
		),
		false,
	);
	assert.equal(
		allowedOrigin(new Headers({ referer: SITE_URL + '/contact' }), SITE_URL),
		true,
	);
});

test('Les quotas par route et client expirent après quinze minutes', () => {
	const wait = createLimiter();
	for (let i = 0; i < 5; i++)
		assert.equal(wait('/api/contact', 'first', 0), 0);
	assert.equal(wait('/api/contact', 'first', 2000), 898);
	assert.equal(wait('/api/contact', 'second', 2000), 0);
	assert.equal(wait('/api/orders', 'first', 2000), 0);
	assert.equal(wait('/api/contact', 'first', 900000), 0);
});

test('Les horaires et le nom de la boutique sont déclarés dans le référencement local', () => {
	assert.equal(localBusiness.name, 'B MARKET par Hassan BOUISSA');
	assert.ok(localBusiness.alternateName.includes('Boucherie Bouissa'));
	assert.equal(
		localBusiness.hasMap,
		'https://www.google.com/maps?cid=16162639084201931500',
	);
	const slots = localBusiness.openingHoursSpecification;
	assert.deepEqual(
		slots.map(({ opens, closes }) => [opens, closes]),
		[
			['09:00', '12:30'],
			['15:30', '19:00'],
		],
	);
	for (const s of slots)
		assert.deepEqual(s.dayOfWeek, [
			'Tuesday',
			'Wednesday',
			'Thursday',
			'Friday',
			'Saturday',
			'Sunday',
		]);
});

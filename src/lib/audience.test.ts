import test from 'node:test';
import assert from 'node:assert/strict';
import { originOf, sectionOf, eligibleTraffic, counters } from './audience';

test('La mesure ignore les espaces privés et ne transmet ni identifiant ni URL', () => {
	for (const page of [
		'/auth',
		'/admin/users',
		'/order-history/7',
		'/verify-email',
		'/account-infos',
		'/politique-confidentialite',
		'/api/orders',
		'/article',
	])
		assert.equal(sectionOf(page), null);
	assert.equal(sectionOf('/recipes/kefta'), 'recipe');
	assert.equal(originOf('https://www.google.fr/search?q=bouissa'), 'google');
	assert.equal(originOf('https://google.fr.example.com/private'), 'other');
	assert.equal(originOf('https://bmarket.fr/products'), 'direct');
	for (const h of [
		{ 'user-agent': 'Googlebot' },
		{ 'user-agent': 'Safari', dnt: '1' },
		{ 'user-agent': 'Firefox', 'sec-gpc': '1' },
	] as Record<string, string>[])
		assert.equal(eligibleTraffic(new Headers(h)), false);
});
test('Une visite se renouvelle après trente minutes et le visiteur une fois par jour', () => {
	const hit = { page: 'home', source: 'google' } as const;
	assert.deepEqual(counters(hit, 'Android', 10), [
		'views',
		'page.home',
		'people',
		'visits',
		'source.google',
		'device.mobile',
	]);
	assert.deepEqual(counters(hit, 'Android', 39, 10), ['views', 'page.home']);
	assert.deepEqual(counters(hit, 'Mac', 40, 10), [
		'views',
		'page.home',
		'visits',
		'source.google',
		'device.desktop',
	]);
});

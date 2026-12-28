import assert from 'node:assert/strict';
import test from 'node:test';
import { NextRequest } from 'next/server';
import { GET as articles } from '../app/api/article/route';
import { GET as article } from '../app/api/article/[id]/route';
import { GET as categories } from '../app/api/category/route';
import { GET as recipes } from '../app/api/recipes/route';
import { GET as recipe } from '../app/api/recipes/[id]/route';

test('Le catalogue conserve les erreurs 500 sans exposer la cause ni les identifiants', async t => {
	const log = t.mock.method(console, 'error', () => {});
	const request = new NextRequest('https://example.test/');
	const error = new Error('détail confidentiel');
	// Provoquer les erreurs au décodage de la requête, avant tout accès à Prisma.
	Object.defineProperty(request, 'url', {
		get() {
			throw error;
		},
	});
	for (const get of [articles, categories, recipes]) {
		const response = await get(request);
		assert.equal(response.status, 500);
		assert.doesNotMatch(await response.text(), /confidentiel/);
	}
	for (const get of [article, recipe]) {
		const response = await get(request, { params: Promise.reject(error) });
		assert.equal(response.status, 500);
		assert.doesNotMatch(await response.text(), /confidentiel/);
	}
	assert.deepEqual(
		log.mock.calls.map(call => call.arguments),
		['article', 'category', 'recipes', 'article/[id]', 'recipes/[id]'].map(
			path => ['[GET /api/' + path + '] Erreur interne.'],
		),
	);
});

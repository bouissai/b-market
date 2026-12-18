import assert from 'node:assert/strict';
import test from 'node:test';
import { NextRequest } from 'next/server';
import { proxy } from '../proxy';
import { SITE_URL } from './site-seo';

test('Les pages se consultent en lecture seule et les formulaires écrivent via les API', () => {
	for (const method of ['GET', 'HEAD']) {
		const response = proxy(
			new NextRequest(SITE_URL + '/contact', { method }),
		);
		assert.equal(response.status, 200);
		assert.match(
			response.headers.get('Content-Security-Policy') ?? '',
			/nonce-/,
		);
	}
	for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
		const response = proxy(
			new NextRequest(SITE_URL + '/contact', { method }),
		);
		assert.equal(response.status, 405);
		assert.equal(response.headers.get('Allow'), 'GET, HEAD, OPTIONS');
	}
	const options = proxy(new NextRequest(SITE_URL, { method: 'OPTIONS' }));
	assert.equal(options.status, 204);
	const invalid = proxy(
		new NextRequest(SITE_URL + '/api/contact', { method: 'POST' }),
	);
	assert.equal(invalid.status, 403);
	const origin = new URL(
		process.env.AUTH_URL || process.env.NEXTAUTH_URL || SITE_URL,
	).origin;
	const valid = proxy(
		new NextRequest(SITE_URL + '/api/contact', {
			method: 'POST',
			headers: { origin },
		}),
	);
	assert.equal(valid.status, 200);
	assert.equal(valid.headers.get('X-Robots-Tag'), 'noindex, nofollow');
});

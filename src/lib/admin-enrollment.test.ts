import assert from 'node:assert/strict';
import test from 'node:test';
import { beginEnrollment } from '../components/auth/admin-enrollment';

test('Sur Safari, la validation MFA transmet uniquement l’origine du site et refuse les redirections', async t => {
	const post = t.mock.method(globalThis, 'fetch', async () =>
		Response.json({ code: 'code_failed' }, { status: 403 }),
	);
	const result = await beginEnrollment('admin@example.test', 'test', {
		loginCode: '00000000',
	});
	assert.equal(post.mock.callCount(), 1);
	const [url, options] = post.mock.calls[0].arguments;
	assert.equal(url, '/api/security/admin-enrollment');
	assert.equal(options?.mode, 'same-origin');
	assert.equal(options?.referrerPolicy, 'strict-origin');
	assert.equal(options?.redirect, 'error');
	assert.equal(result.code, 'code_failed');
});

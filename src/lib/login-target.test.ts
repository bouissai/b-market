import test from 'node:test';
import assert from 'node:assert/strict';
import { loginTarget, loginLink } from './login-target';

test('La connexion reprend uniquement le panier ou une commande accessible au rôle', () => {
	for (const path of [
		'/checkout',
		'/order-history',
		'/order-history/42',
		'/rotisserie',
	]) {
		assert.equal(loginTarget(path, false), path);
		assert.equal(loginLink(path), '/auth?retour=' + encodeURIComponent(path));
	}
	for (const path of [
		'/admin',
		'/admin/orders',
		'/admin/orders/25',
		'/admin/users',
		'/admin/rotisserie',
		'/admin/audience',
	]) {
		assert.equal(loginTarget(path, true), path);
		assert.equal(loginTarget(path, false), '/');
	}
	for (const path of [
		'//example.org',
		'https://example.org',
		'/admin/orders/../users',
		'/order-history/42?external=1',
		'/order-history/2147483648',
		'/order-history/-1',
		'javascript:alert(1)',
		null,
	]) {
		assert.equal(loginTarget(path, true), '/');
		assert.equal(loginTarget(path, false), '/');
		assert.equal(loginLink(path), '/auth');
	}
});

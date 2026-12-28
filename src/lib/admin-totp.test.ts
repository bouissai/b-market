import assert from 'node:assert/strict';
import test from 'node:test';
import { randomBytes } from 'node:crypto';
import { Secret, TOTP, URI } from 'otpauth';
import {
	assertMfaKey,
	makeRecoveryCodes,
	makeTotp,
	openTotp,
	recoveryDigest,
	sealTotp,
	verifyTotp,
} from './admin-totp';

const email = 'admin+test@example.test';

test('La configuration TOTP est compatible avec les applications mobiles', () => {
	const { secret, uri } = makeTotp(email);
	const config = URI.parse(uri);
	assert.ok(config instanceof TOTP);
	assert.equal(config.label, email);
	assert.equal(config.issuer, 'B Market');
	assert.equal(config.period, 30);
	assert.equal(config.algorithm, 'SHA1');
	assert.equal(config.digits, 6);
	assert.ok(config.secret.bytes.length >= 20);
	assert.ok(config.secret.base32 === secret);
	assert.ok(makeTotp(email).secret !== secret);
});

test('Le pas validé tient compte de la dérive et ne peut pas être réutilisé', t => {
	const now = 1_700_000_000_000;
	const step = Math.floor(now / 30_000);
	t.mock.method(Date, 'now', () => now);
	const secret = Secret.fromLatin1('12345678901234567890').base32;
	const config = new TOTP({
		secret,
		period: 30,
		algorithm: 'SHA1',
		digits: 6,
	});
	const code = (offset: number) =>
		config.generate({ timestamp: now + offset * 30_000 });
	for (const offset of [-1, 0, 1]) {
		const accepted = verifyTotp(secret, code(offset), step - 2, now);
		assert.equal(accepted, step + offset);
		assert.equal(verifyTotp(secret, code(offset), accepted, now), null);
	}
	assert.equal(verifyTotp(secret, code(0), step - 1), step);
	assert.equal(verifyTotp(secret, code(-1), step, now), null);
	assert.equal(verifyTotp(secret, code(-2), step - 3, now), null);
	assert.equal(verifyTotp(secret, code(2), step - 1, now), null);
	assert.equal(verifyTotp(secret, code(1), step + 1, now + 30_000), null);
	assert.equal(verifyTotp(secret, code(0), Number.NaN, now), null);
	assert.equal(verifyTotp(secret, code(0), step - 1, Number.NaN), null);
	for (const invalid of ['', '00000', '1234567', '9999ab', code(0) + ' '])
		assert.equal(verifyTotp(secret, invalid, -1, now), null);
});

test('La clé MFA est dédiée et les enveloppes sont liées au compte et à la version', () => {
	const savedEnv = process.env;
	try {
		// Isoler la configuration du processus de test sans lire les clés du poste.
		process.env = {
			NODE_ENV: 'test',
			AUTH_SECRET: randomBytes(32).toString('hex'),
		};
		const { secret } = makeTotp(email);
		const seal = () => sealTotp('account-a', secret);
		assert.throws(assertMfaKey);
		assert.throws(seal);
		for (const invalid of [
			'',
			'a'.repeat(63),
			'F'.repeat(65),
			'z'.repeat(64),
		]) {
			process.env.ADMIN_MFA_KEY = invalid;
			assert.throws(assertMfaKey);
			assert.throws(seal);
		}
		process.env.ADMIN_MFA_KEY = randomBytes(32).toString('hex');
		assert.doesNotThrow(assertMfaKey);
		const sealed = seal();
		assert.ok(sealed !== seal());
		assert.ok(!sealed.includes(secret));
		assert.ok(openTotp('account-a', sealed) === secret);
		assert.throws(() => openTotp('account-b', sealed));
		assert.throws(() => openTotp('account-a', 'v2' + sealed.slice(2)));
		assert.throws(() => openTotp('account-a', sealed.slice(0, -1)));
		for (const i of [3, 25, sealed.length - 1]) {
			const changed =
				sealed.slice(0, i) +
				(sealed[i] === 'A' ? 'B' : 'A') +
				sealed.slice(i + 1);
			assert.throws(() => openTotp('account-a', changed));
		}
		process.env.ADMIN_MFA_KEY = randomBytes(32).toString('hex');
		assert.throws(() => openTotp('account-a', sealed));
		delete process.env.ADMIN_MFA_KEY;
		assert.throws(() => openTotp('account-a', sealed));
	} finally {
		process.env = savedEnv;
	}
});

test('Huit codes de secours distincts avec empreintes normalisées par compte', () => {
	const codes = makeRecoveryCodes();
	assert.equal(codes.length, 8);
	assert.equal(new Set(codes).size, 8);
	for (const code of codes) {
		assert.ok(/^([0-9A-F]{5}-){3}[0-9A-F]{5}$/.test(code));
		const digest = recoveryDigest('account-a', code);
		assert.ok(/^[0-9a-f]{64}$/.test(digest));
		assert.ok(
			digest ===
				recoveryDigest(
					'account-a',
					code.replaceAll('-', ' ').toLowerCase(),
				),
		);
		assert.ok(
			digest === recoveryDigest('account-a', code.replaceAll('-', '')),
		);
		assert.ok(digest !== recoveryDigest('account-b', code));
	}
});

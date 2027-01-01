import test from 'node:test';
import assert from 'node:assert/strict';
import {
	accountPhone,
	needsLoginCode,
	passwordChangeSchema,
	profileSchema,
	registrationSchema,
	reservationAccessSchema,
	signInSchema,
	signUpSchema,
	verificationSchema,
} from '../types/user';
import {
	contactChanged,
	digest,
	newSecret,
	publicAccount,
	adminSessionDeadline,
	adminSessionExpires,
} from './auth-security';

const account = {
	firstname: ' Léa ',
	lastname: 'L’Olivier',
	phone: '+33612345678',
	email: 'Lea@example.com',
};

test('registration normalizes names and email, and validates phone and confirmation', () => {
	const parsed = registrationSchema.parse(account);
	assert.equal(parsed.firstname, 'Léa');
	assert.equal(parsed.email, 'lea@example.com');
	assert.equal(
		registrationSchema.safeParse({ ...account, phone: '' }).success,
		true,
	);
	assert.equal(
		registrationSchema.safeParse({ ...account, phone: 'tel' }).success,
		false,
	);
	assert.equal(
		registrationSchema.safeParse({ ...account, lastname: '<br>' }).success,
		false,
	);
	assert.equal(
		signUpSchema.safeParse({ ...account, confirmEmail: 'else@example.com' })
			.success,
		false,
	);
});

test('registration and profile updates reject role, account and credential fields', () => {
	const { firstname, lastname } = account;
	for (const fields of [
		{ id: 'other' },
		{ isAdmin: true },
		{ canReserve: true },
		{ emailVerified: true },
		{ password: 'a password' },
	]) {
		assert.equal(
			registrationSchema.safeParse({ ...account, ...fields }).success,
			false,
		);
		assert.equal(
			profileSchema.safeParse({ firstname, lastname, ...fields }).success,
			false,
		);
	}
	assert.equal(profileSchema.safeParse(account).success, false);
	assert.deepEqual(Object.keys(publicAccount).sort(), [
		'email',
		'firstname',
		'id',
		'lastname',
		'phone',
	]);
});

test('La décision de la boutique est explicite et liée à la version du compte', () => {
	const grant = {
		canReserve: true,
		expectedVersion: '2026-12-18T18:15:00.000Z',
	};
	assert.equal(reservationAccessSchema.safeParse(grant).success, true);
	assert.equal(
		reservationAccessSchema.safeParse({ ...grant, canReserve: false })
			.success,
		true,
	);
	for (const input of [
		{ canReserve: true },
		{ ...grant, canReserve: 'true' },
		{ ...grant, email: account.email },
		{ ...grant, isAdmin: true },
		{ ...grant, expectedVersion: 'invalid' },
	]) {
		assert.equal(reservationAccessSchema.safeParse(input).success, false);
	}
});

test('Seule une modification réelle des coordonnées impose une nouvelle autorisation', () => {
	const current = registrationSchema.parse(account);
	assert.equal(accountPhone('06 12 34 56 78'), '+33612345678');
	assert.equal(
		contactChanged(current, { ...current, phone: '0612345678' }),
		false,
	);
	assert.equal(contactChanged(current, current), false);
	assert.equal(
		contactChanged({ ...current, phone: null }, { ...current, phone: '' }),
		false,
	);
	assert.equal(
		contactChanged(current, { ...current, firstname: 'Jean' }),
		true,
	);
	assert.equal(
		contactChanged(current, { ...current, lastname: 'Martin' }),
		true,
	);
	assert.equal(contactChanged(current, { ...current, phone: '' }), true);
});

test('password setup requires the complete link token and rejects bcrypt truncation', () => {
	const token = newSecret();
	const password = 'une phrase assez longue pour le test';
	assert.equal(
		verificationSchema.safeParse({ token, password }).success,
		true,
	);
	assert.notEqual(newSecret(), token);
	assert.notEqual(digest(token), token);
	assert.equal(
		verificationSchema.safeParse({ token: digest(token), password }).success,
		false,
	);
	for (const value of ['test', 'é'.repeat(37), 'abcd\0e', '     ', '😃😃😃']) {
		assert.equal(
			verificationSchema.safeParse({ token, password: value }).success,
			false,
		);
	}
	assert.equal(passwordChangeSchema.safeParse({ password }).success, false);
	assert.equal(
		signInSchema.safeParse({ email: account.email, password: 'ancien-mdp' })
			.success,
		true,
	);
});

test('Activation, récupération et changement exigent 15 caractères sans invalider l’ancien mot de passe', () => {
	const token = newSecret();
	const currentPassword = 'court';
	for (const password of [
		'court',
		'x'.repeat(14),
		'😃'.repeat(14),
		' '.repeat(15),
		'x'.repeat(73),
	]) {
		assert.ok(!verificationSchema.safeParse({ token, password }).success);
		assert.ok(
			!passwordChangeSchema.safeParse({ currentPassword, password }).success,
		);
	}
	for (const password of ['x'.repeat(15), '😃'.repeat(15), 'x'.repeat(72)]) {
		assert.ok(verificationSchema.safeParse({ token, password }).success);
		assert.ok(
			passwordChangeSchema.safeParse({ currentPassword, password }).success,
		);
	}
});

test('Les anciens mots de passe courts restent acceptés avec code à la connexion', () => {
	const password = 'court';
	assert.ok(needsLoginCode(password, false));
	assert.ok(needsLoginCode('x'.repeat(14), false));
	assert.ok(needsLoginCode('😃'.repeat(8), false));
	assert.ok(!needsLoginCode('x'.repeat(15), false));
	const input = { email: account.email, password };
	assert.ok(
		signInSchema.safeParse({ ...input, loginCode: '00123456' }).success,
	);
	for (const loginCode of ['000', '123456789', 'abcdefgh', '1234567 '])
		assert.ok(!signInSchema.safeParse({ ...input, loginCode }).success);
	assert.ok(
		!signInSchema.safeParse({ ...input, password: 'court\0court\0court' })
			.success,
	);
});

test('Le rôle en base impose le code admin indépendamment du minimum de création', () => {
	for (const password of ['court', 'x'.repeat(15), 'x'.repeat(72)]) {
		assert.ok(needsLoginCode(password, true));
	}
	const password = 'une phrase assez longue pour le test';
	const request = { email: account.email, password, isAdmin: false };
	const parsed = signInSchema.parse({ ...request, resend: 'yes' });
	assert.equal('isAdmin' in parsed, false);
	assert.equal(parsed.resend, 'yes');
	assert.equal(
		signInSchema.parse({ ...request, loginCode: '00001234' }).loginCode,
		'00001234',
	);
});

test('Les codes TOTP et le jeton d’association ont des formats distincts du code e-mail', () => {
	const credentials = {
		email: 'admin@example.test',
		password: 'valeur de test',
	};
	const token = 'x'.repeat(43);
	assert.ok(
		signInSchema.safeParse({
			...credentials,
			totp: '012345',
			enrollmentToken: token,
		}).success,
	);
	for (const invalid of [
		{ totp: '12345678' },
		{ totp: ' 12345' },
		{ totp: 123456 },
		{ loginCode: '123456' },
		{ enrollmentToken: 'x'.repeat(42) },
	]) {
		assert.equal(
			signInSchema.safeParse({ ...credentials, ...invalid }).success,
			false,
		);
	}
});

test('Seul le choix explicite de mémoriser la connexion est accepté', () => {
	const credentials = {
		email: account.email,
		password: 'mot de passe de test',
	};
	assert.equal(signInSchema.parse(credentials).remember, undefined);
	const parsed = signInSchema.parse({
		...credentials,
		totp: '123456',
		remember: 'yes',
		rememberedAdmin: true,
	});
	assert.equal(parsed.remember, 'yes');
	assert.ok(!('rememberedAdmin' in parsed));
	for (const remember of ['true', 'no', 1, true, 'admin', null]) {
		assert.ok(!signInSchema.safeParse({ ...credentials, remember }).success);
	}
});

test('La connexion administrateur dure 8 h ou 7 jours depuis la validation du code', () => {
	const start = Date.UTC(2027, 0, 1);
	const hour = 3600_000;
	const normal = start + 8 * hour;
	const remembered = start + 7 * 24 * hour;
	assert.equal(adminSessionExpires(false, start).getTime(), normal);
	assert.equal(adminSessionExpires(true, start).getTime(), remembered);
	const session = {
		createdAt: new Date(start),
		expires: new Date(remembered + hour),
	};
	for (const flag of [undefined, false, 'yes', 'true', 1]) {
		assert.equal(adminSessionDeadline(session, flag).getTime(), normal);
	}
	assert.equal(adminSessionDeadline(session, true).getTime(), remembered);
	session.expires = new Date(start + hour);
	assert.equal(adminSessionDeadline(session, true).getTime(), start + hour);
});

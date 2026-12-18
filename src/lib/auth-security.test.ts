import test from 'node:test';
import assert from 'node:assert/strict';
import {
	accountPhone,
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
	for (const value of ['court', 'é'.repeat(37)]) {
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

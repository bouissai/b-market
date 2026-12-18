import test from 'node:test';
import assert from 'node:assert/strict';
import {
	passwordChangeSchema,
	profileSchema,
	registrationSchema,
	signInSchema,
	signUpSchema,
	verificationSchema,
} from '../types/user';
import { digest, newSecret, publicAccount } from './auth-security';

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

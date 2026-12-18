import test from 'node:test';
import assert from 'node:assert/strict';
import {
	canChangeStatus,
	deliveryState,
	eventForChange,
	displayQuantity,
	phoneHref,
	queueKey,
} from './order-flow';
import { orderMail } from './order-mail';
import { countsFor, orderAge } from './order-queue';
import { editOrderInput, reservationInput } from './reservation';
import type { OrderDetailsDTO } from '@/types/order';

const version = '2026-12-18T02:37:40.123Z';
const order: OrderDetailsDTO = {
	id: 42,
	userId: 'client',
	customerName: 'Client Test',
	customerEmail: 'client@example.test',
	customerNote: 'Une demande de découpe',
	date: new Date(version),
	version,
	status: 'PENDING',
	total: 19.9,
	items: [
		{ id: 'item', name: 'Entrecôte', price: 19.9, unit: 'kg', quantity: 1 },
	],
	nbArticles: 1,
	note: null,
	promoDiscount: null,
};
test('Seules les transitions successives et les annulations de demandes actives sont possibles', () => {
	for (const [from, to] of [
		['PENDING', 'PREPARING'],
		['PREPARING', 'READY'],
		['READY', 'COMPLETED'],
		['PENDING_PAYMENT', 'COMPLETED'],
		['READY', 'CANCELLED'],
	] as const)
		assert.ok(canChangeStatus(from, to));
	for (const [from, to] of [
		['PENDING', 'READY'],
		['COMPLETED', 'CANCELLED'],
		['CANCELLED', 'PREPARING'],
		['READY', 'PENDING'],
		['PREPARING', 'COMPLETED'],
	] as const)
		assert.equal(canChangeStatus(from, to), false);
	assert.equal(eventForChange('PENDING', 'PREPARING'), 'PREPARING');
	assert.equal(eventForChange('PREPARING', 'READY'), 'READY');
	assert.equal(eventForChange('READY', 'CANCELLED'), 'CANCELLED');
	assert.equal(eventForChange('READY', 'READY'), null);
	assert.equal(eventForChange('READY', 'COMPLETED'), null);
});
test('Les modifications exigent la version affichée. La demande client reste distincte de la réponse boutique', () => {
	assert.ok(
		editOrderInput.safeParse({
			expectedVersion: version,
			status: 'PREPARING',
		}).success,
	);
	assert.equal(
		editOrderInput.safeParse({ status: 'PREPARING' }).success,
		false,
	);
	assert.equal(
		editOrderInput.safeParse({
			expectedVersion: version,
			customerNote: 'Test',
		}).success,
		false,
	);
	const base = {
		orderItems: [{ articleId: 'a', quantity: 1 }],
		total: 1,
		promoCode: null,
		termsRead: true,
		termsVersion: 'v1',
	};
	const input = reservationInput('v1');
	assert.ok(
		input.safeParse({ ...base, customerNote: 'Deux paquets' }).success,
	);
	assert.equal(
		input.safeParse({ ...base, customerNote: 'X'.repeat(401) }).success,
		false,
	);
	assert.equal(
		input.safeParse({ ...base, note: 'Message frauduleux' }).success,
		false,
	);
});
test('L’alerte boutique ne contient pas les coordonnées du client. Les messages clients ont des consignes distinctes', () => {
	const alert = orderMail('NEW', order);
	assert.equal(alert.to, process.env.RECIPIENT_EMAIL || 'contact@bmarket.fr');
	assert.match(alert.text, /https:\/\/bmarket.fr\/admin\/orders\/42/);
	assert.doesNotMatch(alert.text, /client@example|Client Test|découpe/);
	for (const kind of [
		'RECEIVED',
		'PREPARING',
		'READY',
		'CANCELLED',
	] as const) {
		const mail = orderMail(kind, order);
		assert.equal(mail.to, order.customerEmail);
		assert.match(mail.text, /order-history\/42/);
		assert.doesNotMatch(mail.text, /\/admin/);
	}
	assert.match(orderMail('PREPARING', order).text, /en préparation/);
	assert.match(orderMail('READY', order).text, /prête à retirer/);
	assert.doesNotMatch(orderMail('CANCELLED', order).text, /Retrait au/);
});
test('Les envois réussis et les anciens états ne peuvent pas être relancés', () => {
	const createdAt = new Date(version),
		now = createdAt.getTime();
	const record = {
		kind: 'PREPARING',
		attemptedAt: null,
		sentAt: null,
		failedAt: null,
		createdAt,
	};
	assert.equal(deliveryState(record, 'PREPARING', now), 'sending');
	assert.equal(deliveryState(record, 'PREPARING', now + 121000), 'failed');
	assert.equal(
		deliveryState({ ...record, failedAt: createdAt }, 'READY', now),
		'obsolete',
	);
	assert.equal(
		deliveryState({ ...record, sentAt: createdAt }, 'READY', now),
		'sent',
	);
});
test('La file des retraits respecte les commandes existantes et les numéros sont cliquables sans URI arbitraire', () => {
	const counts = countsFor([
		{ status: 'PENDING', _count: 3 },
		{ status: 'READY', _count: 1 },
		{ status: 'PENDING_PAYMENT', _count: 1 },
		{ status: 'COMPLETED', _count: 5 },
	]);
	assert.equal(counts.ready, 2);
	assert.equal(counts.all, 10);
	assert.equal(counts.active, 5);
	assert.equal(counts.issues, 0);
	assert.equal(countsFor([], 2).issues, 2);
	assert.equal(queueKey('PENDING'), 'pending');
	assert.equal(queueKey('constructor'), 'active');
	assert.equal(displayQuantity(2, '100g'), '2 × 100g');
	assert.equal(displayQuantity(2, 'pièce'), '2 pièces');
	assert.equal(phoneHref('04 38 86 15 65'), 'tel:0438861565');
	assert.equal(phoneHref('javascript:alert(0)'), null);
	assert.equal(orderAge(version, Date.parse(version) + 62000), 'Il y a 1 min');
});

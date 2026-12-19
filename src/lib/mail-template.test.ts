import test from 'node:test';
import assert from 'node:assert/strict';
import { contactMail } from './contact';
import { orderMail } from './order-mail';
import type { OrderDetailsDTO } from '@/types/order';

const order: OrderDetailsDTO = {
	id: 70,
	userId: 'client',
	customerName: 'Client Test',
	customerEmail: 'client@example.test',
	customerNote: 'Confidentiel',
	date: new Date(),
	version: '2026-12-19T07:11:12.000Z',
	status: 'AWAITING_CUSTOMER',
	total: 7.95,
	items: [
		{
			id: 'ligne',
			name: 'Steak <haché> & épices',
			price: 15.9,
			unit: 'kg',
			quantity: 0.5,
		},
	],
	unavailableItems: [
		{ id: 'manque', name: 'Gigot', price: 16, unit: 'kg', quantity: 1 },
	],
	nbArticles: 1,
	note: null,
	promoDiscount: null,
};

test('Le suivi client garde un texte de secours et présente le panier mis à jour en HTML', () => {
	const { html, text } = orderMail('SHORTAGE', order);
	for (const body of [html, text]) {
		assert.match(body, /Gigot/);
		assert.match(body, /7,95/);
		assert.match(body, /500 g/);
		assert.match(body, /https:\/\/bmarket.fr\/order-history\/70/);
		assert.doesNotMatch(body, /\/admin|Confidentiel/);
	}
	assert.match(html, /&lt;haché&gt; &amp; épices/);
	assert.doesNotMatch(html, /<haché>|<img|<script/);
	const cancellation = orderMail('CANCELLED', { ...order, items: [] });
	assert.match(cancellation.html, /Tous les articles/);
	assert.doesNotMatch(cancellation.html, /Total TTC|Retrait au/);
	assert.match(orderMail('RECEIVED', order).html, /https:\/\/bmarket.fr\/cgv/);
});

test('Les alertes de commande HTML destinées à la boutique ne contiennent pas de données client', () => {
	for (const kind of ['NEW', 'ACCEPTED', 'DECLINED'] as const) {
		const { html } = orderMail(kind, order);
		assert.match(html, /https:\/\/bmarket.fr\/admin\/orders\/70/);
		assert.doesNotMatch(
			html,
			/client@example|Client Test|Confidentiel|Gigot|Steak/,
		);
	}
});

test('Les e-mails de contact et devis échappent le contenu extérieur', () => {
	const input = {
		name: 'Nora Test',
		email: 'nora@example.test',
		phone: '0612345678',
		message: 'Une ligne\n<img src="x"> & <script>non</script>',
	};
	for (const mail of [
		contactMail({ ...input, subject: 'Question <test>' }),
		contactMail({ ...input, eventType: 'family', guests: '12' }),
	]) {
		assert.equal(mail.replyTo, input.email);
		assert.match(mail.html, /Une ligne<br>&lt;img/);
		assert.doesNotMatch(mail.html, /<script>|<img|<test>/);
		assert.ok(mail.text.includes(input.message));
	}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { deliveryState, mailEvents } from './order-flow';
import { orderMail } from './order-mail';
import type { OrderDetailsDTO, ReplacementDTO } from '@/types/order';

const version = '2026-12-19T07:11:12.000Z';
const proposal: ReplacementDTO = {
	id: 'proposal',
	itemId: 'steak',
	original: {
		articleId: 'beef',
		name: 'Bifteck de tende de tranche',
		unit: 'kg',
		price: 20,
		quantity: 0.5,
	},
	replacement: {
		articleId: 'beef',
		name: 'Bifteck <poire> & merlan',
		unit: 'kg',
		price: 24,
		quantity: 0.75,
	},
	message: 'Message privé du boucher',
	totalBefore: 13.5,
	totalWith: 20.7,
	totalWithout: 4.5,
	status: 'PROPOSED',
	createdAt: version,
	answeredAt: null,
};
const order: OrderDetailsDTO = {
	id: 51,
	userId: 'client',
	customerName: 'Client Test',
	customerEmail: 'client@example.test',
	customerPhone: '0678900000',
	customerNote: 'Découpe spéciale',
	note: 'Note interne',
	date: new Date(version),
	version,
	status: 'AWAITING_CUSTOMER',
	total: proposal.totalBefore,
	items: [
		{ id: proposal.itemId, ...proposal.original },
		{ id: 'egg', name: 'Œufs', price: 5, quantity: 1, unit: 'boîte' },
	],
	nbArticles: 2,
	promoDiscount: 0.1,
	replacements: [proposal],
};
const privateDetails =
	/Client Test|client@example|0678900000|Message privé|Découpe spéciale|Note interne/;

test('Le client compare la coupe et les deux estimations remisées avant de répondre sur son compte', () => {
	const mail = orderMail('PROPOSAL', order);
	assert.equal(mail.to, order.customerEmail);
	for (const body of [mail.html, mail.text]) {
		assert.match(body, /tende de tranche/);
		assert.match(body, /poire/);
		assert.match(body, /500 g/);
		assert.match(body, /750 g/);
		assert.match(body, /20,00.*\/kg/);
		assert.match(body, /24,00.*\/kg/);
		assert.match(body, /13,50/);
		assert.match(body, /Accepter le remplacement[\s\S]+20,70/);
		assert.match(body, /Retirer l’article et garder le reste[\s\S]+4,50/);
		assert.match(body, /Tout annuler sans frais/);
		assert.match(body, /https:\/\/bmarket.fr\/order-history\/51/);
		assert.doesNotMatch(body, /\/admin|Retrait au/);
		assert.doesNotMatch(body, privateDetails);
	}
	assert.match(mail.html, /&lt;poire&gt; &amp; merlan/);
	assert.doesNotMatch(mail.html, /<poire>/);
});

test('Le client ne peut garder le reste si la proposition concerne le dernier article', () => {
	const mail = orderMail('PROPOSAL', {
		...order,
		items: [order.items[0]],
		nbArticles: 1,
		total: 9,
		replacements: [
			{ ...proposal, totalBefore: 9, totalWith: 16.2, totalWithout: 0 },
		],
	});
	for (const body of [mail.html, mail.text]) {
		assert.match(body, /Accepter le remplacement/);
		assert.match(body, /Tout annuler sans frais/);
		assert.doesNotMatch(body, /Retirer l’article et garder le reste/);
	}
	assert.throws(() =>
		orderMail('PROPOSAL', {
			...order,
			replacements: [{ ...proposal, status: 'REMOVED' }],
		}),
	);
});

test('La boutique reçoit le choix et le bon à revoir sans données personnelles ni détail du panier', () => {
	for (const [kind, total, title] of [
		['REPLACED', 20.7, /Remplacement accepté/],
		['REMOVED', 4.5, /Article retiré/],
		['DECLINED', 0, /Sélection refusée/],
	] as const) {
		const mail = orderMail(kind, { ...order, total });
		assert.equal(
			mail.to,
			process.env.RECIPIENT_EMAIL || 'contact@bmarket.fr',
		);
		assert.match(mail.subject, title);
		for (const body of [mail.html, mail.text]) {
			assert.match(body, /https:\/\/bmarket.fr\/admin\/orders\/51/);
			assert.doesNotMatch(body, /Bifteck|poire|Œufs|order-history/);
			assert.doesNotMatch(body, privateDetails);
			if (kind === 'REPLACED') assert.match(body, /20,70/);
			if (kind === 'REMOVED') assert.match(body, /4,50/);
			if (kind === 'DECLINED')
				assert.match(body, /annulé toute sa réservation/);
		}
	}
});

test('L’annulation totale confirme la décision du client sans les détails de la proposition', () => {
	const mail = orderMail('CANCELLED', {
		...order,
		status: 'CANCELLED',
		replacements: [{ ...proposal, status: 'CANCELLED', answeredAt: version }],
	});
	assert.equal(mail.to, order.customerEmail);
	for (const body of [mail.html, mail.text]) {
		assert.match(body, /a été annulée/);
		assert.match(body, /order-history\/51/);
		assert.doesNotMatch(
			body,
			/Accepter le remplacement|Retrait au|Total TTC|poire/,
		);
		assert.doesNotMatch(body, privateDetails);
	}
});

test('Le suivi admin ne propose de relance que pour le message encore pertinent', () => {
	const createdAt = new Date(version);
	for (const [kind, status] of [
		['PROPOSAL', 'AWAITING_CUSTOMER'],
		['REPLACED', 'PENDING'],
		['REMOVED', 'PENDING'],
	] as const) {
		const row = {
			kind,
			createdAt,
			attemptedAt: createdAt,
			failedAt: createdAt,
			sentAt: null,
		};
		assert.ok(mailEvents[kind].label);
		assert.equal(deliveryState(row, status), 'failed');
		assert.equal(deliveryState(row, 'PREPARING'), 'obsolete');
		assert.equal(
			deliveryState({ ...row, superseded: true }, status),
			'obsolete',
		);
		assert.equal(
			deliveryState({ ...row, sentAt: createdAt }, status),
			'sent',
		);
	}
});

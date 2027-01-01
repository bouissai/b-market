// Exécuter avec NODE_ENV=test et tsx scripts/test-replacements.ts sur une base
// PostgreSQL locale jetable bm_replacements_test, après prisma migrate deploy.
// La suite crée uniquement des données fictives et ne déclenche aucun envoi.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { prisma } from '../src/lib/prisma';
import {
	answerReplacement,
	answerShortage,
	cancelReservation,
	getOrderById,
	OrderError,
	proposeReplacement,
	reportShortage,
	updateOrder,
} from '../src/services/orderService';
import type { OrderDetailsDTO } from '../src/types/order';
import type { ReplacementDecision } from '../src/lib/reservation';

async function main() {
	assert.equal(process.env.NODE_ENV, 'test');
	const url = new URL(process.env.DATABASE_URL ?? '');
	assert.equal(url.pathname, '/bm_replacements_test');
	assert(['127.0.0.1', 'localhost'].includes(url.hostname));
	const [local] = await prisma.$queryRaw<{ ok: boolean }[]>`
		SELECT current_database() = 'bm_replacements_test' AND
			(inet_server_addr() IS NULL OR inet_server_addr() IN ('127.0.0.1', '::1')) AS ok`;
	assert(local.ok);
	const key = randomUUID();
	const contact = {
		firstname: 'Camille',
		lastname: 'Fixture',
		phone: '',
		email: key + '@example.test',
	};
	const user = await prisma.user.create({
		data: {
			...contact,
			password: '-',
			canReserve: true,
			emailVerified: new Date(),
		},
	});
	const category = await prisma.category.create({ data: { name: key } });
	async function article(name: string, price: number) {
		return prisma.article.create({
			data: {
				name: name + ' ' + key,
				price,
				categoryId: category.id,
				image: '',
				unit: 'kg',
			},
		});
	}
	const steak = await article('Bifteck', 20);
	const rest = await article('Merguez', 15);
	const alternative = await article('Faux-filet', 24);
	async function fixture(only = false, online = true) {
		const items = [
			{ articleId: steak.id, quantity: 0.5, price: 20 },
			...(only ? [] : [{ articleId: rest.id, quantity: 1, price: 15 }]),
		];
		const { id } = await prisma.order.create({
			data: {
				...contact,
				userId: user.id,
				online,
				total: only ? 9 : 22.5,
				promoDiscountAtOrder: 0.1,
				items: { create: items },
			},
		});
		const order = await getOrderById(id, user.id);
		assert(order);
		return order;
	}
	function offer(order: OrderDetailsDTO, articleId = steak.id) {
		return proposeReplacement(order.id, {
			expectedVersion: order.version,
			proposal: {
				itemId: order.items.find(i => i.articleId === steak.id)!.id,
				articleId,
				name: 'Bifteck dans la poire',
				unit: 'kg',
				price: 24,
				quantity: 0.75,
				message: 'Cette pièce vous convient-elle ?',
			},
		});
	}
	function respond(
		order: OrderDetailsDTO,
		decision: ReplacementDecision['decision'],
		owner = user.id,
	) {
		return answerReplacement(order.id, owner, {
			expectedVersion: order.version,
			replacementId: order.replacements![0].id,
			decision,
		});
	}
	const refused = (attempt: Promise<unknown>, status = 409) =>
		assert.rejects(
			attempt,
			err => err instanceof OrderError && err.status === status,
		);
	for (const decision of ['replace', 'remove', 'cancel'] as const) {
		const original = await fixture();
		await refused(offer(original, rest.id));
		const pending = await offer(original);
		const { id, version } = pending;
		assert.equal(pending.status, 'AWAITING_CUSTOMER');
		assert.equal(pending.total, 22.5);
		assert.equal(pending.replacements![0].totalWith, 29.7);
		assert.equal(pending.replacements![0].totalWithout, 13.5);
		await refused(offer(original));
		await refused(respond(pending, decision, 'other'), 404);
		await refused(answerShortage(id, user.id, version, 'accept'));
		await refused(
			updateOrder(id, {
				expectedVersion: version,
				status: 'PREPARING',
				updates: [],
			}),
		);
		const answered = await respond(pending, decision);
		await refused(respond(pending, 'cancel'));
		const current = await getOrderById(id, null);
		assert.deepEqual(current, answered);
		assert.equal(
			answered.status,
			decision === 'cancel' ? 'CANCELLED' : 'PENDING',
		);
		assert.equal(
			answered.total,
			{ replace: 29.7, remove: 13.5, cancel: 22.5 }[decision],
		);
		assert.equal(
			answered.replacements![0].status,
			{ replace: 'REPLACED', remove: 'REMOVED', cancel: 'CANCELLED' }[
				decision
			],
		);
		assert(!!answered.replacements![0].answeredAt);
		assert(!!answered.items.find(i => i.articleId === rest.id));
		const item = answered.items.find(i => i.articleId === steak.id);
		if (decision === 'replace') {
			assert.equal(item?.name, 'Bifteck dans la poire');
			assert.equal(item?.price, 24);
			assert.equal(item?.quantity, 0.75);
			await refused(cancelReservation(id, user.id));
			const second = await offer(answered, alternative.id);
			await refused(
				respond({ ...pending, version: second.version }, 'remove'),
			);
			const accepted = await respond(second, 'replace');
			assert.equal(accepted.replacements!.length, 2);
			assert(accepted.items.some(i => i.articleId === alternative.id));
		} else if (decision === 'remove') {
			assert.equal(item, undefined);
			assert.equal(answered.unavailableItems![0].articleId, steak.id);
			await cancelReservation(id, user.id, answered.version);
			assert(
				await prisma.orderNotification.findUnique({
					where: { orderId_kind: { orderId: id, kind: 'DECLINED' } },
				}),
			);
		} else assert.equal(item?.price, 20);
	}
	await refused(offer(await fixture(false, false)));
	const sole = await offer(await fixture(true));
	await refused(respond(sole, 'remove'));
	const closed = await updateOrder(sole.id, {
		expectedVersion: sole.version,
		status: 'CANCELLED',
		updates: [],
	});
	assert.equal(closed.replacements![0].answeredAt, null);
	assert.equal(closed.replacements![0].status, 'CANCELLED');
	const parallel = await offer(await fixture());
	const results = await Promise.allSettled([
		respond(parallel, 'remove'),
		respond(parallel, 'replace'),
	]);
	assert.equal(results.filter(x => x.status === 'fulfilled').length, 1);
	const saved = await getOrderById(parallel.id, user.id);
	assert(saved);
	assert.equal(saved.total, saved.items.length === 1 ? 13.5 : 29.7);
	const simple = await fixture();
	const shortage = await reportShortage(simple.id, simple.version, [
		simple.items[0].id,
	]);
	const kept = await answerShortage(
		simple.id,
		user.id,
		shortage.version,
		'accept',
	);
	assert.equal(kept.items.length, 1);
	assert.equal(kept.status, 'PENDING');
	console.log(
		'Remplacement, retrait, annulation, historique, concurrence et rupture simple vérifiés.',
	);
}
main()
	.catch(error => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(() => prisma.$disconnect());

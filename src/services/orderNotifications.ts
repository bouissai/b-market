import { prisma } from '@/lib/prisma';
import { sendMail } from '@/lib/email';
import {
	deliveryState,
	isMailEvent,
	mailEvents,
	type DeliveryState,
	type MailEvent,
} from '@/lib/order-flow';
import { orderMail } from '@/lib/order-mail';
import { getOrderById } from './orderService';

export async function notificationStates(orderId: number) {
	const rows = await prisma.orderNotification.findMany({
		where: { orderId },
		include: { order: { select: { status: true } } },
		orderBy: { createdAt: 'asc' },
	});
	return rows.flatMap<DeliveryState>(row =>
		isMailEvent(row.kind)
			? [{ kind: row.kind, state: deliveryState(row, row.order.status) }]
			: [],
	);
}

// La ligne est créée dans la même transaction que le changement d’état.
// Une prise en charge atomique empêche deux onglets de relancer le même envoi.
async function deliver(orderId: number, kind: MailEvent, retry: boolean) {
	const attemptedAt = new Date();
	const expired = new Date(attemptedAt.getTime() - 120000);
	const where = {
		orderId,
		kind,
		order: { status: mailEvents[kind].status },
		superseded: false,
		sentAt: null,
	};
	const claimed = await prisma.orderNotification.updateMany({
		where: {
			...where,
			...(retry
				? {
						OR: [
							{ failedAt: { not: null } },
							{ attemptedAt: { lte: expired } },
							{ attemptedAt: null, createdAt: { lte: expired } },
						],
					}
				: { attemptedAt: null }),
		},
		data: { attemptedAt, failedAt: null },
	});
	if (!claimed.count) return;
	try {
		const order = await getOrderById(orderId, null);
		if (!order || order.status !== mailEvents[kind].status) return;
		await sendMail(orderMail(kind, order));
	} catch {
		await prisma.orderNotification.updateMany({
			where: { orderId, kind, attemptedAt },
			data: { failedAt: new Date() },
		});
		return;
	}
	await prisma.orderNotification.updateMany({
		where: { orderId, kind, attemptedAt },
		data: { sentAt: new Date() },
	});
}

export async function notifyOrder(orderId: number, retry = false) {
	try {
		const items = await notificationStates(orderId);
		await Promise.all(
			items
				.filter(i => i.state === (retry ? 'failed' : 'sending'))
				.map(i => deliver(orderId, i.kind, retry)),
		);
	} catch {
		console.error(
			'Traitement des notifications de réservation indisponible.',
		);
	}
}

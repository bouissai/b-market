import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
	queues,
	deliveryState,
	type OrderQueue,
	mailEvents,
} from '@/lib/order-flow';
import { countsFor, type OrderPulse, type QueuePage } from '@/lib/order-queue';
import { orderNumber } from '@/lib/reservation';
import type { OrderStatusKey } from '@/types/order';

function matching(q: string): Prisma.OrderWhereInput {
	if (!q) return {};
	const id = orderNumber.safeParse(q.replace(/^#|^n°/i, ''));
	const tokens = q
		.replace(/[\\%_]/g, '\\$&')
		.split(/\s+/)
		.slice(0, 6);
	const phone = q.replace(/[. ()-]/g, '');
	return {
		OR: [
			...(id.success ? [{ id: id.data }] : []),
			...(/^\+?\d{2,15}$/.test(phone)
				? [{ phone: { contains: phone } }, { phone: { contains: q } }]
				: []),
			{
				AND: tokens.map(contains => ({
					OR: [
						{ firstname: { contains, mode: 'insensitive' } },
						{ lastname: { contains, mode: 'insensitive' } },
					],
				})),
			},
		],
	};
}

function deliveryIssues(): Prisma.OrderWhereInput {
	const expired = new Date(Date.now() - 120000);
	return {
		OR: Object.entries(mailEvents).map(([kind, { status }]) => ({
			status,
			notifications: {
				some: {
					kind,
					sentAt: null,
					OR: [
						{ failedAt: { not: null } },
						{ attemptedAt: { lte: expired } },
						{ attemptedAt: null, createdAt: { lte: expired } },
					],
				},
			},
		})),
	};
}
export async function orderPulse(): Promise<OrderPulse> {
	const [groups, issues] = await Promise.all([
		prisma.order.groupBy({
			by: ['status'],
			_count: true,
			_max: { updatedAt: true, id: true },
			orderBy: { status: 'asc' },
		}),
		prisma.order.count({ where: deliveryIssues() }),
	]);
	const { pending, preparing, ready } = countsFor(groups);
	return {
		latest: groups.find(g => g.status === 'PENDING')?._max.id ?? 0,
		revision:
			groups
				.map(g =>
					[g.status, g._count, g._max.updatedAt?.getTime()].join('-'),
				)
				.join('/') +
			'/' +
			issues,
		pending,
		preparing,
		ready,
		issues,
	};
}

export async function listQueue(
	key: OrderQueue,
	q: string,
	requestedPage: number,
): Promise<QueuePage> {
	const match = matching(q);
	const issueFilter = { AND: [match, deliveryIssues()] };
	const [groups, issues] = await Promise.all([
		prisma.order.groupBy({ by: ['status'], where: match, _count: true }),
		prisma.order.count({ where: issueFilter }),
	]);
	const counts = countsFor(groups, issues);
	const take = 15;
	const pages = Math.max(1, Math.ceil(counts[key] / take));
	const page = Math.min(requestedPage, pages);
	const statuses = queues[key].statuses;
	const orders = await prisma.order.findMany({
		where:
			key === 'issues'
				? issueFilter
				: {
						...match,
						...(statuses.length ? { status: { in: statuses } } : {}),
					},
		orderBy:
			key === 'active'
				? [{ status: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }]
				: {
						id: ['pending', 'preparing', 'ready'].includes(key)
							? 'asc'
							: 'desc',
					},
		take,
		skip: (page - 1) * take,
		select: {
			id: true,
			firstname: true,
			lastname: true,
			phone: true,
			status: true,
			createdAt: true,
			updatedAt: true,
			customerNote: true,
			note: true,
			total: true,
			items: {
				select: {
					id: true,
					quantity: true,
					price: true,
					unitAtOrder: true,
					nameAtOrder: true,
					article: { select: { name: true, unit: true } },
				},
			},
			notifications: { where: { sentAt: null } },
		},
	});
	return {
		page,
		pages,
		counts,
		orders: orders.map(o => ({
			id: o.id,
			status: o.status as OrderStatusKey,
			date: o.createdAt.toISOString(),
			version: o.updatedAt.toISOString(),
			customerName: [o.firstname, o.lastname].join(' '),
			customerPhone: o.phone,
			total: o.total,
			note: o.note,
			customerNote: o.customerNote,
			items: o.items.map(i => ({
				id: i.id,
				quantity: i.quantity,
				price: i.price,
				unit: i.unitAtOrder ?? i.article.unit,
				name: i.nameAtOrder ?? i.article.name,
			})),
			mailProblem: o.notifications.some(
				n => deliveryState(n, o.status) === 'failed',
			),
		})),
	};
}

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
import { orderLines } from './orderService';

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
					superseded: false,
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
	const [groups, issues, roast] = await Promise.all([
		prisma.order.groupBy({
			by: ['status'],
			_count: true,
			_max: { updatedAt: true, id: true },
			orderBy: { status: 'asc' },
		}),
		prisma.order.count({ where: deliveryIssues() }),
		prisma.roastBooking.aggregate({
			where: { channel: 'WEB' },
			_max: { createdAt: true },
		}),
	]);
	const { pending, waiting, preparing, ready } = countsFor(groups);
	return {
		latestRoast: roast._max.createdAt?.getTime() ?? 0,
		latest: Math.max(0, ...groups.map(g => g._max.id ?? 0)),
		revision:
			groups
				.map(g =>
					[g.status, g._count, g._max.updatedAt?.getTime()].join('-'),
				)
				.join('/') +
			'/' +
			issues,
		pending,
		waiting,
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
	const skip = (page - 1) * take;
	const rows = (
		where: Prisma.OrderWhereInput,
		offset: number,
		limit: number,
	) =>
		prisma.order.findMany({
			where,
			orderBy: {
				id: ['active', 'pending', 'waiting', 'preparing', 'ready'].includes(
					key,
				)
					? 'asc'
					: 'desc',
			},
			take: limit,
			skip: offset,
			select: {
				id: true,
				firstname: true,
				lastname: true,
				phone: true,
				status: true,
				createdAt: true,
				updatedAt: true,
				customerNote: true,
				online: true,
				note: true,
				total: true,
				items: {
					include: {
						article: { select: { name: true, unit: true, image: true } },
					},
				},
				replacements: {
					orderBy: { createdAt: 'desc' },
					take: 1,
					select: { status: true },
				},
				notifications: { where: { sentAt: null } },
			},
		});
	// Paginer dans l’ordre des actions au comptoir, même si les demandes
	// en attente du client occupent à elles seules plusieurs pages.
	const batches = [];
	if (key === 'active') {
		let start = 0;
		for (const status of statuses) {
			const size = groups.find(g => g.status === status)?._count ?? 0;
			const offset = Math.max(0, skip - start);
			const limit = Math.min(size - offset, skip + take - start);
			if (limit > 0) batches.push(rows({ ...match, status }, offset, limit));
			start += size;
		}
	} else {
		const where =
			key === 'issues'
				? issueFilter
				: {
						...match,
						...(statuses.length ? { status: { in: statuses } } : {}),
					};
		batches.push(rows(where, skip, take));
	}
	const orders = (await Promise.all(batches)).flat();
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
			online: o.online,
			...orderLines(o.items),
			latestReplacementStatus: o.replacements[0]?.status,
			mailProblem: o.notifications.some(
				n => deliveryState(n, o.status) === 'failed',
			),
		})),
	};
}

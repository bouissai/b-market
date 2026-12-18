import { prisma } from '@/lib/prisma';
import { summarizePickups } from '@/lib/sales';
import { calculateDateRanges } from '@/lib/helpers/dateRangeHelper';
import type { StatsPeriod, StatsResponse } from '@/types/stats';

function growth(value: number, previous: number) {
	return previous > 0
		? Math.round(((value - previous) / previous) * 10000) / 100
		: null;
}
export async function getStats(
	period: StatsPeriod,
): Promise<StatsResponse | null> {
	const range = calculateDateRanges(period);
	if (!range) return null;
	const current = { gte: range.current.startDate, lte: range.current.endDate };
	const previous = {
		gte: range.previous.startDate,
		lte: range.previous.endDate,
	};
	// La clôture est terminale. updatedAt correspond au retrait, qui peut
	// avoir lieu un autre jour que la demande de réservation.
	const groupsQuery = prisma.order.groupBy({
		by: ['status'],
		_count: true,
		where: { createdAt: current },
		orderBy: { status: 'asc' },
	});
	const [groups, customers, oldCount, oldTotal, rows] =
		await prisma.$transaction(
			[
				groupsQuery,
				prisma.order.findMany({
					where: { createdAt: current },
					select: { userId: true },
					distinct: ['userId'],
				}),
				prisma.order.count({ where: { createdAt: previous } }),
				prisma.order.aggregate({
					where: { status: 'COMPLETED', updatedAt: previous },
					_sum: { total: true },
				}),
				prisma.order.findMany({
					where: { status: 'COMPLETED', updatedAt: current },
					orderBy: { updatedAt: 'asc' },
					select: {
						updatedAt: true,
						total: true,
						items: {
							where: { unavailable: false },
							select: {
								quantity: true,
								price: true,
								unitAtOrder: true,
								nameAtOrder: true,
								article: {
									select: {
										id: true,
										name: true,
										unit: true,
										image: true,
										price: true,
										category: { select: { name: true } },
									},
								},
							},
						},
					},
				}),
			],
			{ isolationLevel: 'RepeatableRead' },
		);
	const pickup = summarizePickups(rows, period);
	const totalOrders = groups.reduce((sum, g) => sum + g._count, 0);
	return {
		period,
		totalOrders,
		uniqueCustomers: customers.length,
		ordersByStatus: groups.map(({ status, _count }) => ({
			status,
			count: _count,
		})),
		ordersGrowth: growth(totalOrders, oldCount),
		revenueGrowth: growth(pickup.totalRevenue, oldTotal._sum.total ?? 0),
		...pickup,
	};
}

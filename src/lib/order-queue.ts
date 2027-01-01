import { type OrderQueue, queues, queueKeys } from './order-flow';
import type { OrderDetailsDTO, ReplacementDTO } from '@/types/order';

export type QueueOrder = Pick<
	OrderDetailsDTO,
	| 'id'
	| 'status'
	| 'customerName'
	| 'version'
	| 'customerPhone'
	| 'customerNote'
	| 'total'
	| 'items'
	| 'unavailableItems'
	| 'online'
	| 'note'
> & {
	date: string;
	mailProblem: boolean;
	latestReplacementStatus?: ReplacementDTO['status'];
};
export type QueuePage = {
	orders: QueueOrder[];
	counts: Record<OrderQueue, number>;
	page: number;
	pages: number;
};
export type OrderPulse = {
	latest: number;
	latestRoast: number;
	revision: string;
	pending: number;
	waiting: number;
	preparing: number;
	ready: number;
	issues: number;
};

export function countsFor(
	groups: { status: string; _count: number }[],
	issues = 0,
) {
	const counts = {} as QueuePage['counts'];
	for (const key of queueKeys) {
		const statuses: readonly string[] = queues[key].statuses;
		counts[key] = groups.reduce(
			(sum, g) =>
				sum +
				(!statuses.length || statuses.includes(g.status) ? g._count : 0),
			0,
		);
	}
	counts.issues = issues;
	return counts;
}
export function orderAge(created: string, now: number) {
	const minutes = Math.floor((now - new Date(created).getTime()) / 60000);
	if (minutes < 1) return 'À l’instant';
	if (minutes < 60) return 'Il y a ' + minutes + ' min';
	const hours = Math.floor(minutes / 60);
	if (hours < 24)
		return (
			'Il y a ' +
			hours +
			' h' +
			(minutes % 60 ? ' ' + String(minutes % 60).padStart(2, '0') : '')
		);
	return new Intl.DateTimeFormat('fr-FR', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'Europe/Paris',
	}).format(new Date(created));
}

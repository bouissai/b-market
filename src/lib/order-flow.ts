import type { OrderStatusKey } from '@/types/order';

export const steps: Partial<
	Record<OrderStatusKey, { label: string; next: OrderStatusKey }>
> = {
	PENDING: { label: 'Confirmer', next: 'PREPARING' },
	PREPARING: { label: 'Prête à retirer', next: 'READY' },
	READY: { label: 'Marquer retirée', next: 'COMPLETED' },
	PENDING_PAYMENT: { label: 'Marquer réglée et retirée', next: 'COMPLETED' },
};

export function canChangeStatus(
	previous: OrderStatusKey,
	next: OrderStatusKey | undefined,
) {
	if (previous === 'AWAITING_CUSTOMER') return next === 'CANCELLED';
	const step = steps[previous];
	return (
		!!step &&
		(!next || next === previous || next === step.next || next === 'CANCELLED')
	);
}

export const queues = {
	active: {
		label: 'En cours',
		statuses: [
			'PENDING',
			'PREPARING',
			'READY',
			'PENDING_PAYMENT',
			'AWAITING_CUSTOMER',
		],
	},
	pending: { label: 'À confirmer', statuses: ['PENDING'] },
	waiting: {
		label: 'Réponse client attendue',
		statuses: ['AWAITING_CUSTOMER'],
	},
	preparing: { label: 'En préparation', statuses: ['PREPARING'] },
	ready: { label: 'Au retrait', statuses: ['READY', 'PENDING_PAYMENT'] },
	completed: { label: 'Retirées', statuses: ['COMPLETED'] },
	cancelled: { label: 'Annulées', statuses: ['CANCELLED'] },
	all: { label: 'Toutes', statuses: [] },
	issues: { label: 'Envois à vérifier', statuses: [] },
} satisfies Record<string, { label: string; statuses: OrderStatusKey[] }>;
export type OrderQueue = keyof typeof queues;
export const queueKeys = Object.keys(queues) as OrderQueue[];
export function queueKey(value?: string | null): OrderQueue {
	return (
		queueKeys.find(k => k === value || k.toUpperCase() === value) ?? 'active'
	);
}

export const mailEvents = {
	NEW: { status: 'PENDING', label: 'Alerte boutique' },
	RECEIVED: { status: 'PENDING', label: 'Réception de la demande' },
	SHORTAGE: { status: 'AWAITING_CUSTOMER', label: 'Choix demandé au client' },
	PROPOSAL: {
		status: 'AWAITING_CUSTOMER',
		label: 'Remplacement proposé au client',
	},
	REPLACED: {
		status: 'PENDING',
		label: 'Remplacement accepté · alerte boutique',
	},
	REMOVED: {
		status: 'PENDING',
		label: 'Article retiré · alerte boutique',
	},
	ACCEPTED: {
		status: 'PENDING',
		label: 'Accord du client transmis à la boutique',
	},
	DECLINED: {
		status: 'CANCELLED',
		label: 'Refus du client transmis à la boutique',
	},
	PREPARING: { status: 'PREPARING', label: 'Confirmation' },
	READY: { status: 'READY', label: 'Retrait disponible' },
	CANCELLED: { status: 'CANCELLED', label: 'Annulation' },
} as const;
export type MailEvent = keyof typeof mailEvents;
export function isMailEvent(value: string): value is MailEvent {
	return Object.hasOwn(mailEvents, value);
}
export function eventForChange(previous: string, next?: OrderStatusKey) {
	return next && previous !== next && isMailEvent(next) ? next : null;
}
export interface DeliveryState {
	kind: MailEvent;
	state: 'sending' | 'sent' | 'failed' | 'obsolete';
}
export function deliveryState(
	n: {
		kind: string;
		superseded?: boolean;
		sentAt: Date | null;
		attemptedAt: Date | null;
		failedAt: Date | null;
		createdAt: Date;
	},
	status: string,
	now = Date.now(),
): DeliveryState['state'] {
	if (n.sentAt) return 'sent';
	if (n.superseded) return 'obsolete';
	if (!isMailEvent(n.kind) || mailEvents[n.kind].status !== status)
		return 'obsolete';
	if (n.failedAt || now - (n.attemptedAt ?? n.createdAt).getTime() >= 120000)
		return 'failed';
	return 'sending';
}
export { displayQuantity } from './quantities';
export function phoneHref(value?: string) {
	const compact = value?.replace(/[. ()-]/g, '');
	return compact && /^\+?\d{8,15}$/.test(compact) ? 'tel:' + compact : null;
}

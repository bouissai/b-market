import { z } from 'zod';
import { HOURS } from './opening-hours';
import { CGV_VERSION } from './legal';

export const channels = {
	PHONE: 'Téléphone',
	SHOP: 'Comptoir',
	DIRECT: 'Vente directe',
	WEB: 'Site',
};
export type Channel = keyof typeof channels;
type Movement = { state: string; qty: number };
export function stockOf(total: number, bookings: Movement[]) {
	let reserved = 0,
		picked = 0;
	for (const b of bookings) {
		if (b.state === 'BOOKED') reserved += b.qty;
		if (b.state === 'PICKED') picked += b.qty;
	}
	return { reserved, picked, left: total - reserved - picked };
}
export function pickupTimes(first: string, now: string) {
	const result: string[] = [];
	for (let i = 0; i < 24 * 4; i++) {
		const t =
			String(Math.floor(i / 4)).padStart(2, '0') +
			':' +
			String((i % 4) * 15).padStart(2, '0');
		if (
			t >= first &&
			t > now &&
			HOURS.some(h => t >= h.opens && t < h.closes)
		)
			result.push(t);
	}
	return result;
}
const slot = z
	.string()
	.regex(/^[0-2]\d:(00|15|30|45)$/)
	.refine(t => pickupTimes('00:00', '00:00').includes(t));
const day = z.iso.date();
const id = z.uuid();
const priceCents = z.number().int().min(1).max(99999);
const version = z.number().int().min(0);
const amount = z.number().int().min(1).max(999);
export const onlineRoast = z.discriminatedUnion('action', [
	z
		.object({
			action: z.literal('web'),
			day,
			id,
			qty: amount,
			pickup: slot,
			priceCents,
			terms: z.literal(CGV_VERSION),
		})
		.strict(),
	z.object({ action: z.literal('cancel'), day, id }).strict(),
]);
export const staffRoast = z.discriminatedUnion('action', [
	z
		.object({
			action: z.literal('setup'),
			day,
			version,
			total: amount,
			priceCents,
			perCustomer: z.number().int().min(1).max(99),
			firstPickup: slot,
			open: z.boolean(),
		})
		.strict(),
	z.object({ action: z.literal('ready'), day, version }).strict(),
	z.object({ action: z.literal('direct'), day, id, qty: amount }).strict(),
	z
		.object({
			action: z.literal('reserve'),
			day,
			id,
			qty: amount,
			channel: z.enum(['PHONE', 'SHOP']),
			pickup: slot,
			name: z.string().trim().min(1).max(64),
			phone: z
				.string()
				.trim()
				.overwrite(v => v.replace(/[-. ()]/g, ''))
				.regex(/^(?:\+?\d{9,15})?$/),
		})
		.strict(),
	z
		.object({
			action: z.enum(['collect', 'cancel', 'undoSale', 'retry']),
			day,
			id,
		})
		.strict(),
]);
export type OnlineRoast = z.infer<typeof onlineRoast>;
export type StaffRoast = z.infer<typeof staffRoast>;
export type RoastRow = {
	id: string;
	name: string;
	phone: string | null;
	channel: Channel;
	state: string;
	pickup: string;
	qty: number;
	priceCents: number;
	failed: boolean;
};
export type Board = {
	day: string;
	now: string;
	defaults?: { priceCents: number; perCustomer: number; firstPickup: string };
	service: null | {
		total: number;
		reserved: number;
		picked: number;
		left: number;
		priceCents: number;
		firstPickup: string;
		perCustomer: number;
		open: boolean;
		ready: boolean;
		version: number;
	};
	rows: RoastRow[];
	allowed: boolean;
	connected: boolean;
	limit: number;
};
export const money = (cents: number) =>
	(cents / 100).toLocaleString('fr-FR', {
		style: 'currency',
		currency: 'EUR',
	});
export const roastQty = (n: number) => n + ' poulet' + (n > 1 ? 's' : '');

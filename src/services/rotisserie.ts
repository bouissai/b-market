import { prisma } from '@/lib/prisma';
import { ROAST_PRICE_CENTS } from '@/lib/shop-prices';
import { calendarDay, parisClock } from '@/lib/opening-hours';
import {
	pickupTimes,
	stockOf,
	type StaffRoast,
	type OnlineRoast,
	type Board,
	type Channel,
} from '@/lib/rotisserie';
import type { RoastBooking, RoastAlert } from '@prisma/client';

export class RoastError extends Error {
	constructor(
		message: string,
		readonly status = 409,
	) {
		super(message);
	}
}
const expired = 'Le service a changé. Vérifiez le stock actualisé.';
function used(rows: RoastBooking[], id: string | undefined) {
	return rows.reduce(
		(sum, r) =>
			sum +
			(r.channel === 'WEB' && r.userId === id && r.state !== 'CANCELLED'
				? r.qty
				: 0),
		0,
	);
}
export function relevantAlert(kind: string, state: string) {
	return state === 'CANCELLED'
		? kind === 'cancel' || kind === 'release'
		: state === 'BOOKED' && ['customer', 'store', 'ready'].includes(kind);
}
function pending(a: RoastAlert) {
	return (
		!a.sent &&
		(!a.attempt || a.failed || a.attempt.getTime() < Date.now() - 120000)
	);
}
export async function roastBoard(
	staff: boolean,
	userId?: string,
	display = false,
): Promise<Board> {
	const { day, time } = parisClock(new Date());
	const [service, account] = await Promise.all([
		prisma.roastDay.findUnique({
			where: { day },
			include: {
				bookings: {
					orderBy: [{ pickup: 'asc' }, { createdAt: 'asc' }],
					include: { alerts: staff },
				},
			},
		}),
		userId
			? prisma.user.findUnique({
					where: { id: userId },
					select: { canReserve: true, emailVerified: true },
				})
			: null,
	]);
	const result: Board = {
		day,
		now: time,
		connected: !!account,
		allowed: !!(account?.canReserve && account.emailVerified),
		service: null,
		rows: [],
		limit: 0,
	};
	if (!service) {
		if (staff) {
			const previous = await prisma.roastDay.findFirst({
				where: { day: { lt: day } },
				orderBy: { day: 'desc' },
				select: { perCustomer: true, firstPickup: true },
			});
			result.defaults = {
				priceCents: ROAST_PRICE_CENTS,
				perCustomer: previous?.perCustomer ?? 2,
				firstPickup: previous?.firstPickup ?? '11:30',
			};
		}
		return result;
	}
	const { bookings, ...settings } = service;
	const { reserved, picked, left } = stockOf(settings.total, bookings);
	const open =
		settings.open && pickupTimes(settings.firstPickup, time).length > 0;
	result.service = staff
		? { ...settings, left, reserved, picked }
		: {
				...settings,
				open,
				total: 0,
				reserved: 0,
				picked: 0,
				left: time < '19:00' || display ? left : 0,
				version: 0,
			};
	result.limit = Math.max(0, settings.perCustomer - used(bookings, userId));
	result.rows = bookings
		.filter(
			b => staff || (!!userId && b.userId === userId && b.channel === 'WEB'),
		)
		.map(b => ({
			id: b.id,
			channel: b.channel as Channel,
			qty: b.qty,
			priceCents: b.priceCents,
			state: b.state,
			pickup: b.pickup,
			name: staff ? b.name : '',
			phone: staff ? b.phone : null,
			failed:
				staff &&
				b.alerts.some(
					a =>
						relevantAlert(a.kind, b.state) &&
						pending(a) &&
						!!(
							a.failed ||
							a.attempt ||
							b.updatedAt.getTime() < Date.now() - 120000
						),
				),
		}));
	return result;
}
const notifications = (...kinds: string[]) => ({
	create: kinds.map(kind => ({ kind })),
});

export async function changeRoast(
	input: StaffRoast | OnlineRoast,
	actor: { id: string; staff: boolean },
) {
	const day = input.day;
	if (!actor.staff && input.action !== 'web' && input.action !== 'cancel')
		throw new RoastError('Accès réservé à la boutique.', 403);
	return prisma.$transaction(
		async tx => {
			// Toutes les opérations qui peuvent changer le solde partagent le même verrou,
			// y compris si plusieurs serveurs reçoivent des réservations en même temps.
			await tx.$queryRaw`SELECT "day" FROM "RoastDay" WHERE "day" = ${day} FOR UPDATE`;
			const clock = parisClock(new Date());
			if (day !== clock.day)
				throw new RoastError(
					'Cette journée est terminée. Actualisez le service.',
				);
			const service = await tx.roastDay.findUnique({
				where: { day },
				include: { bookings: true },
			});
			const bookings = service?.bookings ?? [];
			const stock = stockOf(service?.total ?? 0, bookings);
			if ('version' in input && input.version !== (service?.version ?? 0))
				throw new RoastError(expired);
			if (input.action === 'setup') {
				const { total, firstPickup, perCustomer, open, priceCents } = input;
				if (total < stock.picked + stock.reserved)
					throw new RoastError(
						'Le total doit couvrir les poulets réservés et déjà remis.',
					);
				if (
					bookings.some(
						b => b.state === 'BOOKED' && b.pickup < firstPickup,
					)
				)
					throw new RoastError(
						'Une réservation est prévue avant cette heure.',
					);
				const data = { total, firstPickup, priceCents, open, perCustomer };
				if (!service) {
					await tx.roastDay.create({ data: { day, ...data } });
				} else
					await tx.roastDay.update({
						where: { day },
						data: { ...data, version: { increment: 1 } },
					});
				await tx.roastBooking.deleteMany({
					where: { day: { lt: calendarDay(day, -6).date } },
				});
				return [];
			}
			if (!service) throw new RoastError(expired);
			const touch = () =>
				tx.roastDay.update({
					where: { day },
					data: { version: { increment: 1 } },
				});
			if (input.action === 'ready') {
				if (service.ready)
					throw new RoastError('La cuisson a déjà été signalée.');
				await tx.roastDay.update({
					where: { day },
					data: { ready: true, version: { increment: 1 } },
				});
				const ids = bookings
					.filter(b => b.state === 'BOOKED' && b.channel === 'WEB')
					.map(b => b.id);
				if (ids.length)
					await tx.roastAlert.createMany({
						data: ids.map(bookingId => ({ bookingId, kind: 'ready' })),
					});
				return ids;
			}
			const current = bookings.find(r => r.id === input.id);
			if (
				input.action === 'reserve' ||
				input.action === 'direct' ||
				input.action === 'web'
			) {
				if (current)
					throw new RoastError(
						'Saisie déjà enregistrée. Consultez la liste avant de recommencer.',
					);
				const direct = input.action === 'direct',
					online = input.action === 'web';
				let userId: string | null = null;
				let name = 'Vente directe',
					phone: string | null = null;
				if (online) {
					const user = await tx.user.findUnique({
						where: { id: actor.id },
						select: {
							canReserve: true,
							emailVerified: true,
							firstname: true,
							lastname: true,
							phone: true,
						},
					});
					if (!user?.canReserve || !user.emailVerified)
						throw new RoastError(
							'La boutique doit autoriser votre compte.',
							403,
						);
					if (!service.open)
						throw new RoastError(
							'Les réservations en ligne sont fermées.',
						);
					if (input.qty + used(bookings, actor.id) > service.perCustomer)
						throw new RoastError(
							'La limite de réservation du jour serait dépassée.',
						);
					if (input.priceCents !== service.priceCents)
						throw new RoastError(
							'Le prix indicatif a changé. Vérifiez votre sélection.',
						);
					userId = actor.id;
					name = user.firstname + ' ' + user.lastname;
					phone = user.phone;
				} else if (!direct) {
					name = input.name;
					phone = input.phone || null;
				}
				if (
					!direct &&
					!pickupTimes(service.firstPickup, clock.time).includes(
						input.pickup,
					)
				)
					throw new RoastError(
						'Choisissez une heure de retrait encore disponible.',
					);
				if (stock.left < input.qty)
					throw new RoastError(
						'Stock insuffisant. Il reste ' +
							stock.left +
							' poulet' +
							(stock.left > 1 ? 's' : '') +
							'.',
					);
				await tx.roastBooking.create({
					data: {
						id: input.id,
						day,
						qty: input.qty,
						priceCents: service.priceCents,
						channel: online ? 'WEB' : direct ? 'DIRECT' : input.channel,
						name,
						phone,
						userId,
						pickup: direct ? clock.time : input.pickup,
						state: direct ? 'PICKED' : 'BOOKED',
						alerts: online
							? notifications('customer', 'store')
							: undefined,
					},
				});
				await touch();
				return online ? [input.id] : [];
			}
			if (
				!current ||
				(!actor.staff &&
					(current.userId !== actor.id || current.channel !== 'WEB'))
			)
				throw new RoastError('Réservation introuvable.', 404);
			if (input.action === 'retry') return [input.id];
			const undo = input.action === 'undoSale';
			if (
				undo
					? current.state !== 'PICKED' || current.channel !== 'DIRECT'
					: current.state !== 'BOOKED'
			)
				throw new RoastError('Cette ligne a déjà été traitée.');
			const cancel = input.action !== 'collect';
			const notify = cancel && current.channel === 'WEB';
			await tx.roastBooking.update({
				where: { id: input.id },
				data: {
					state: cancel ? 'CANCELLED' : 'PICKED',
					alerts: notify
						? notifications(
								'cancel',
								...(!actor.staff ? ['release'] : []),
							)
						: undefined,
				},
			});
			await touch();
			return notify ? [input.id] : [];
		},
		{ isolationLevel: 'ReadCommitted' },
	);
}

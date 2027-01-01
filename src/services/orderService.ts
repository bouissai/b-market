import { validQuantity, unitChanged } from '@/lib/quantities';
import type { Prisma } from '@prisma/client';
import {
	canChangeStatus,
	eventForChange,
	type MailEvent,
} from '@/lib/order-flow';
import { prisma } from '@/lib/prisma';
import {
	birdInstructions,
	sameCart,
	totals,
	validPromo,
	type Reservation,
	type AdminOrder,
	type OrderChanges,
} from '@/lib/reservation';
import type { OrderDetailsDTO, orderDTO, OrderStatusKey } from '@/types/order';

export class OrderError extends Error {
	constructor(
		message: string,
		readonly status = 409,
	) {
		super(message);
	}
}

const details = {
	items: {
		include: { article: { select: { name: true, image: true, unit: true } } },
	},
} satisfies Prisma.OrderInclude;

type OrderWithItems = Prisma.OrderGetPayload<{ include: typeof details }>;

export function orderLines(rows: OrderWithItems['items']) {
	const items: OrderDetailsDTO['items'] = [];
	const unavailableItems: OrderDetailsDTO['items'] = [];
	for (const row of rows) {
		const target = row.unavailable ? unavailableItems : items;
		target.push({
			id: row.id,
			articleId: row.articleId,
			quantity: row.quantity,
			price: row.price,
			image: row.article.image,
			unit: row.unitAtOrder ?? row.article.unit,
			name: row.nameAtOrder ?? row.article.name,
		});
	}
	return { items, unavailableItems };
}

function toDetails(order: OrderWithItems): OrderDetailsDTO {
	const lines = orderLines(order.items);
	return {
		id: order.id,
		userId: order.userId,
		customerName: [order.firstname, order.lastname].join(' '),
		customerEmail: order.email,
		version: order.updatedAt.toISOString(),
		customerNote: order.customerNote,
		customerPhone: order.phone,
		date: order.createdAt,
		total: order.total,
		status: order.status as OrderStatusKey,
		note: order.note,
		promoDiscount: order.promoDiscountAtOrder,
		online: order.online,
		nbArticles: lines.items.length,
		...lines,
	};
}

export async function getAllOrders(): Promise<orderDTO[]> {
	const orders = await prisma.order.findMany({
		select: {
			id: true,
			firstname: true,
			lastname: true,
			total: true,
			status: true,
			_count: { select: { items: { where: { unavailable: false } } } },
		},
		orderBy: { createdAt: 'desc' },
	});
	return orders.map(order => ({
		id: order.id,
		customerName: [order.firstname, order.lastname].join(' '),
		total: order.total,
		nbArticles: order._count.items,
		status: order.status as OrderStatusKey,
	}));
}

export async function getOrderById(
	id: number,
	owner: string | null,
): Promise<OrderDetailsDTO | null> {
	const order = await prisma.order.findUnique({
		where: owner === null ? { id } : { id, userId: owner },
		include: details,
	});
	return order && toDetails(order);
}

export async function getOrdersByUserId(
	userId: string,
): Promise<OrderDetailsDTO[]> {
	const orders = await prisma.order.findMany({
		where: { userId },
		include: details,
		orderBy: { createdAt: 'desc' },
	});
	return orders.map(toDetails);
}

function checkedTotal(
	items: {
		price: number;
		quantity: number;
		unit: string;
		nameAtOrder?: string | null;
	}[],
	discount?: number,
) {
	if (
		!items.length ||
		items.length > 100 ||
		items.some(
			item =>
				!Number.isFinite(item.price) ||
				item.price < 0 ||
				!validQuantity(
					item.quantity,
					item.unit,
					item.nameAtOrder ?? undefined,
				),
		)
	) {
		throw new OrderError('Articles ou quantités invalides.');
	}
	const { total } = totals(items, discount);
	if (!Number.isFinite(total) || total < 0)
		throw new OrderError('Total invalide.');
	return total;
}

export async function createOrder(
	userId: string,
	request: Reservation | AdminOrder,
): Promise<OrderDetailsDTO> {
	return prisma.$transaction(
		async tx => {
			const customer = await tx.user.findUnique({
				where: { id: userId },
				select: {
					firstname: true,
					lastname: true,
					email: true,
					phone: true,
					canReserve: true,
					emailVerified: true,
				},
			});
			if (!customer) throw new OrderError('Compte introuvable.', 404);

			// Une réservation consomme exactement le panier affiché. Une autre
			// requête ne peut pas le réutiliser ni supprimer de nouveaux ajouts.
			if ('termsRead' in request) {
				if (!customer.emailVerified || !customer.canReserve)
					throw new OrderError(
						'La boutique doit activer la réservation en ligne sur votre compte. Votre panier est conservé.',
						403,
					);
				const cart = await tx.cart.findUnique({
					where: { userId },
					select: {
						id: true,
						cartItems: {
							where: { article: { archivedAt: null } },
							select: {
								articleId: true,
								quantity: true,
								unitAtAdd: true,
								article: { select: { unit: true } },
							},
						},
					},
				});
				if (!cart || !sameCart(request.orderItems, cart.cartItems))
					throw new OrderError(
						'Le panier a changé. Vérifiez vos articles et votre historique.',
					);
				if (
					cart.cartItems.some(item =>
						unitChanged(item.unitAtAdd, item.article.unit),
					)
				)
					throw new OrderError(
						'Une unité de vente a changé. Choisissez à nouveau la quantité dans votre panier.',
					);
				const removed = await tx.cartItem.deleteMany({
					where: { cartId: cart.id, article: { archivedAt: null } },
				});
				if (removed.count !== request.orderItems.length)
					throw new OrderError('Panier déjà traité.');
			}

			const articles = await tx.article.findMany({
				where: {
					id: { in: request.orderItems.map(item => item.articleId) },
					archivedAt: null,
				},
				select: { id: true, price: true, unit: true, name: true },
			});
			const byId = new Map(articles.map(article => [article.id, article]));
			const items = request.orderItems.map(({ articleId, quantity }) => {
				const article = byId.get(articleId);
				if (!article) throw new OrderError('Un article est indisponible.');
				return {
					articleId,
					quantity,
					price: article.price,
					unit: article.unit,
					nameAtOrder: article.name,
				};
			});

			const birds =
				'termsRead' in request
					? birdInstructions(items, request.birds)
					: '';
			if (birds === null)
				throw new OrderError(
					'Vérifiez le nombre de volailles entières et leur poids dans votre panier.',
				);
			const promoRef =
				'promoCode' in request
					? request.promoCode && { code: request.promoCode }
					: request.promoCodeId && { id: request.promoCodeId };
			let promoCodeId: string | null = null;
			let discount = 0;
			if (promoRef) {
				const promo = await tx.promoCode.findUnique({ where: promoRef });
				if (!promo || !validPromo(promo, new Date()))
					throw new OrderError('Ce code promo n’est plus valable.');
				const consumed = await tx.promoCode.updateMany({
					where: { id: promo.id, useCount: promo.useCount, active: true },
					data: { useCount: { increment: 1 } },
				});
				if (consumed.count !== 1)
					throw new OrderError('Code promo indisponible. Réessayez.');
				promoCodeId = promo.id;
				discount = promo.discount;
			}

			const total = checkedTotal(items, discount);
			if (request.total !== total)
				throw new OrderError(
					'Les prix ont changé. Vérifiez le nouveau total.',
				);
			const saved = await tx.order.create({
				data: {
					userId,
					firstname: customer.firstname,
					lastname: customer.lastname,
					email: customer.email,
					online: 'termsRead' in request,
					promoDiscountAtOrder: promoCodeId ? discount : null,
					phone: customer.phone ?? '',
					status: 'PENDING',
					note: 'note' in request ? request.note : null,
					customerNote:
						'termsRead' in request
							? [birds, request.customerNote]
									.filter(Boolean)
									.join('\n') || null
							: null,
					notifications:
						'termsRead' in request
							? { create: [{ kind: 'NEW' }, { kind: 'RECEIVED' }] }
							: undefined,
					total,
					promoCodeId,
					items: {
						create: items.map(({ unit, ...item }) => ({
							...item,
							unitAtOrder: unit,
						})),
					},
				},
				include: details,
			});
			return toDetails(saved);
		},
		{ isolationLevel: 'Serializable' },
	);
}

// Une deuxième rupture peut demander un nouvel accord et une nouvelle confirmation.
// Chaque type d’envoi conserve la dernière tentative pour cette réservation.
function enqueue(orderId: number, ...kinds: MailEvent[]) {
	return {
		upsert: kinds.map(kind => ({
			where: { orderId_kind: { orderId, kind } },
			create: { kind },
			update: {
				createdAt: new Date(),
				superseded: false,
				attemptedAt: null,
				sentAt: null,
				failedAt: null,
			},
		})),
	};
}

function nextVersion(previous: Date, expected: string) {
	if (previous.toISOString() !== expected)
		throw new OrderError(
			'La réservation a changé. Actualisez-la avant de continuer.',
		);
	return new Date(Math.max(Date.now(), previous.getTime() + 1));
}

export async function reportShortage(
	id: number,
	expected: string,
	ids: string[],
) {
	return prisma.$transaction(
		async tx => {
			const order = await tx.order.findUnique({
				where: { id },
				include: details,
			});
			if (!order) throw new OrderError('Commande introuvable.', 404);
			const updatedAt = nextVersion(order.updatedAt, expected);
			if (!['PENDING', 'PREPARING'].includes(order.status))
				throw new OrderError(
					'Le signalement est possible avant la mise à disposition, hors attente de réponse.',
				);

			const affected = await tx.orderItem.updateMany({
				where: { orderId: id, unavailable: false, id: { in: ids } },
				data: { unavailable: true },
			});
			if (!ids.length || affected.count !== ids.length)
				throw new OrderError(
					'Vérifiez les lignes sélectionnées sur ce bon.',
				);
			const remaining = order.items.filter(
				item => !item.unavailable && !ids.includes(item.id),
			);
			const partial = remaining.length > 0;
			const { total } = totals(remaining, order.promoDiscountAtOrder ?? 0);
			// Un retour à PENDING ne doit pas réactiver les anciens e-mails en échec.
			await tx.orderNotification.updateMany({
				where: { orderId: id, sentAt: null },
				data: { superseded: true },
			});
			const saved = await tx.order.update({
				where: { id },
				data: {
					updatedAt,
					total,
					status: partial ? 'AWAITING_CUSTOMER' : 'CANCELLED',
					notifications: enqueue(id, partial ? 'SHORTAGE' : 'CANCELLED'),
				},
				include: details,
			});
			return toDetails(saved);
		},
		{ isolationLevel: 'Serializable' },
	);
}

export async function answerShortage(
	id: number,
	userId: string,
	expected: string,
	decision: 'accept' | 'decline',
) {
	return prisma.$transaction(
		async tx => {
			const order = await tx.order.findUnique({
				where: { id, userId },
				select: { status: true, updatedAt: true },
			});
			if (!order) throw new OrderError('Réservation introuvable.', 404);
			const updatedAt = nextVersion(order.updatedAt, expected);
			if (order.status !== 'AWAITING_CUSTOMER')
				throw new OrderError('Cette réservation n’attend plus de réponse.');
			const accepted = decision === 'accept';
			const saved = await tx.order.update({
				where: { id, userId },
				data: {
					updatedAt,
					status: accepted ? 'PENDING' : 'CANCELLED',
					notifications: accepted
						? enqueue(id, 'ACCEPTED')
						: enqueue(id, 'DECLINED', 'CANCELLED'),
				},
				include: details,
			});
			return toDetails(saved);
		},
		{ isolationLevel: 'Serializable' },
	);
}

export async function updateOrder(id: number, changes: OrderChanges) {
	return prisma.$transaction(
		async tx => {
			const order = await tx.order.findUnique({
				where: { id },
				select: {
					status: true,
					updatedAt: true,
					total: true,
					promoDiscountAtOrder: true,
					online: true,
					items: {
						where: { unavailable: true },
						select: { id: true },
						take: 1,
					},
				},
			});
			if (!order) throw new OrderError('Commande introuvable.', 404);

			const updatedAt = nextVersion(
				order.updatedAt,
				changes.expectedVersion,
			);
			if (changes.updates.length && (order.online || order.items.length))
				throw new OrderError(
					'Pour un article manquant, signalez une rupture sur le bon.',
				);
			if (!canChangeStatus(order.status as OrderStatusKey, changes.status))
				throw new OrderError(
					'Cette étape ne correspond plus à l’état de la commande.',
				);
			const kind = eventForChange(order.status, changes.status);
			for (const change of changes.updates) {
				if (change.action === 'add') {
					const article = await tx.article.findUnique({
						where: { id: change.articleId, archivedAt: null },
						select: { id: true, price: true, unit: true, name: true },
					});
					if (!article) throw new OrderError('Article introuvable.', 404);
					if (!validQuantity(change.quantity, article.unit, article.name))
						throw new OrderError('Quantité invalide pour cet article.');
					await tx.orderItem.upsert({
						where: {
							orderId_articleId: { orderId: id, articleId: article.id },
						},
						update: { quantity: { increment: change.quantity } },
						create: {
							orderId: id,
							articleId: article.id,
							quantity: change.quantity,
							price: article.price,
							unitAtOrder: article.unit,
							nameAtOrder: article.name,
						},
					});
				} else {
					// Le formulaire d’édition envoie l’identifiant de la ligne existante.
					const where = { orderId: id, id: change.articleId };
					const result =
						change.action === 'delete'
							? await tx.orderItem.deleteMany({ where })
							: await tx.orderItem.updateMany({
									where,
									data: { quantity: change.quantity },
								});
					if (result.count !== 1)
						throw new OrderError('Ligne de commande introuvable.', 404);
				}
			}

			let total = order.total;
			if (changes.updates.length) {
				const items = await tx.orderItem.findMany({
					where: { orderId: id },
					select: {
						price: true,
						quantity: true,
						unitAtOrder: true,
						nameAtOrder: true,
						article: { select: { unit: true, name: true } },
					},
				});
				total = checkedTotal(
					items.map(i => ({
						...i,
						unit: i.unitAtOrder ?? i.article.unit,
						nameAtOrder: i.nameAtOrder ?? i.article.name,
					})),
					order.promoDiscountAtOrder ?? undefined,
				);
			}
			const saved = await tx.order.update({
				where: { id },
				data: {
					updatedAt,
					status: changes.status,
					note: changes.note,
					total,
					notifications: kind ? enqueue(id, kind) : undefined,
				},
				include: details,
			});
			return toDetails(saved);
		},
		{ isolationLevel: 'Serializable' },
	);
}

export async function cancelReservation(
	id: number,
	userId: string,
	expectedVersion?: string,
) {
	await prisma.$transaction(async tx => {
		const cancelled = await tx.order.updateMany({
			where: {
				id,
				userId,
				status: 'PENDING',
				...(expectedVersion
					? { updatedAt: new Date(expectedVersion) }
					: { items: { none: { unavailable: true } } }),
			},
			data: { status: 'CANCELLED' },
		});
		if (cancelled.count !== 1)
			throw new OrderError(
				'Cette réservation ne peut plus être annulée en ligne. Contactez la boutique.',
			);
		await tx.orderNotification.create({
			data: { orderId: id, kind: 'CANCELLED' },
		});
	});
}

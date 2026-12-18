import { validQuantity, unitChanged } from '@/lib/quantities';
import type { Prisma } from '@prisma/client';
import { canChangeStatus, eventForChange } from '@/lib/order-flow';
import { prisma } from '@/lib/prisma';
import {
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
	promoCode: { select: { discount: true } },
} satisfies Prisma.OrderInclude;

function toDetails(
	order: Prisma.OrderGetPayload<{ include: typeof details }>,
): OrderDetailsDTO {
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
		promoDiscount: order.promoCode?.discount ?? null,
		nbArticles: order.items.length,
		items: order.items.map(
			({
				id,
				articleId,
				article,
				quantity,
				price,
				unitAtOrder,
				nameAtOrder,
			}) => ({
				id,
				articleId,
				quantity,
				price,
				...article,
				unit: unitAtOrder ?? article.unit,
				name: nameAtOrder ?? article.name,
			}),
		),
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
			_count: { select: { items: true } },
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
	items: { price: number; quantity: number; unit: string }[],
	discount?: number,
) {
	if (
		!items.length ||
		items.length > 100 ||
		items.some(
			item =>
				!Number.isFinite(item.price) ||
				item.price < 0 ||
				!validQuantity(item.quantity, item.unit),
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
				},
			});
			if (!customer) throw new OrderError('Compte introuvable.', 404);

			// Une réservation consomme exactement le panier affiché. Une autre
			// requête ne peut pas le réutiliser ni supprimer de nouveaux ajouts.
			if ('termsRead' in request) {
				const cart = await tx.cart.findUnique({
					where: { userId },
					select: {
						id: true,
						cartItems: {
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
					where: { cartId: cart.id },
				});
				if (removed.count !== request.orderItems.length)
					throw new OrderError('Panier déjà traité.');
			}

			const articles = await tx.article.findMany({
				where: {
					id: { in: request.orderItems.map(item => item.articleId) },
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
					...customer,
					phone: customer.phone ?? '',
					status: 'PENDING',
					note: 'note' in request ? request.note : null,
					customerNote:
						'customerNote' in request
							? request.customerNote || null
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

export async function updateOrder(id: number, changes: OrderChanges) {
	return prisma.$transaction(
		async tx => {
			const order = await tx.order.findUnique({
				where: { id },
				select: {
					status: true,
					updatedAt: true,
					total: true,
					promoCode: { select: { discount: true } },
				},
			});
			if (!order) throw new OrderError('Commande introuvable.', 404);

			if (order.updatedAt.toISOString() !== changes.expectedVersion)
				throw new OrderError(
					'Une autre personne a modifié cette commande. Actualisez-la avant de continuer.',
				);
			if (!canChangeStatus(order.status as OrderStatusKey, changes.status))
				throw new OrderError(
					'Cette étape ne correspond plus à l’état de la commande.',
				);
			const kind = eventForChange(order.status, changes.status);
			for (const change of changes.updates) {
				if (change.action === 'add') {
					const article = await tx.article.findUnique({
						where: { id: change.articleId },
						select: { id: true, price: true, unit: true, name: true },
					});
					if (!article) throw new OrderError('Article introuvable.', 404);
					if (!validQuantity(change.quantity, article.unit))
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
						article: { select: { unit: true } },
					},
				});
				total = checkedTotal(
					items.map(i => ({
						...i,
						unit: i.unitAtOrder ?? i.article.unit,
					})),
					order.promoCode?.discount,
				);
			}
			const saved = await tx.order.update({
				where: { id },
				data: {
					status: changes.status,
					note: changes.note,
					total,
					notifications: kind ? { create: { kind } } : undefined,
				},
				include: details,
			});
			return toDetails(saved);
		},
		{ isolationLevel: 'Serializable' },
	);
}

export async function cancelReservation(id: number, userId: string) {
	await prisma.$transaction(async tx => {
		const cancelled = await tx.order.updateMany({
			where: { id, userId, status: 'PENDING' },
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

import type { Prisma } from '@prisma/client';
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
		customerPhone: order.phone,
		date: order.createdAt,
		total: order.total,
		status: order.status as OrderStatusKey,
		note: order.note,
		promoDiscount: order.promoCode?.discount ?? null,
		nbArticles: order.items.length,
		items: order.items.map(({ id, articleId, article, quantity, price }) => ({
			id,
			articleId,
			quantity,
			price,
			...article,
		})),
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
	items: { price: number; quantity: number }[],
	discount?: number,
) {
	if (
		!items.length ||
		items.length > 100 ||
		items.some(
			item =>
				!Number.isFinite(item.price) ||
				item.price < 0 ||
				item.quantity < 1 ||
				item.quantity > 99,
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
						cartItems: { select: { articleId: true, quantity: true } },
					},
				});
				if (!cart || !sameCart(request.orderItems, cart.cartItems))
					throw new OrderError(
						'Le panier a changé. Vérifiez vos articles et votre historique.',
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
				select: { id: true, price: true },
			});
			const prices = new Map(
				articles.map(article => [article.id, article.price]),
			);
			const items = request.orderItems.map(({ articleId, quantity }) => {
				const price = prices.get(articleId);
				if (price === undefined)
					throw new OrderError('Un article est indisponible.');
				return { articleId, quantity, price };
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
					total,
					promoCodeId,
					items: { create: items },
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
				select: { total: true, promoCode: { select: { discount: true } } },
			});
			if (!order) throw new OrderError('Commande introuvable.', 404);

			for (const change of changes.updates) {
				if (change.action === 'add') {
					const article = await tx.article.findUnique({
						where: { id: change.articleId },
						select: { id: true, price: true },
					});
					if (!article) throw new OrderError('Article introuvable.', 404);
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
					select: { price: true, quantity: true },
				});
				total = checkedTotal(items, order.promoCode?.discount);
			}
			const saved = await tx.order.update({
				where: { id },
				data: { status: changes.status, note: changes.note, total },
				include: details,
			});
			return toDetails(saved);
		},
		{ isolationLevel: 'Serializable' },
	);
}

export async function cancelReservation(id: number, userId: string) {
	const cancelled = await prisma.order.updateMany({
		where: { id, userId, status: 'PENDING' },
		data: { status: 'CANCELLED' },
	});
	if (cancelled.count !== 1)
		throw new OrderError(
			'Cette réservation ne peut plus être annulée en ligne. Contactez la boutique.',
		);
}

export async function deleteOrder(id: number) {
	await prisma.$transaction([
		prisma.orderItem.deleteMany({ where: { orderId: id } }),
		prisma.order.delete({ where: { id } }),
	]);
}

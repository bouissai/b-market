import { validQuantity, unitChanged } from '@/lib/quantities';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import type { CartGetDto } from '@/types/cart';
import type { BulkCartResult } from '@/types/recipe';
import type { Reservation } from '@/lib/reservation';

type Items = Reservation['orderItems'];

export async function getCartByUserId(
	userId: string,
	db: Prisma.TransactionClient = prisma,
): Promise<CartGetDto | null> {
	return db.cart.findUnique({
		where: { userId },
		select: {
			id: true,
			userId: true,
			cartItems: {
				where: { article: { archivedAt: null } },
				select: {
					quantity: true,
					unitAtAdd: true,
					article: {
						select: {
							id: true,
							name: true,
							unit: true,
							image: true,
							price: true,
						},
					},
				},
				orderBy: { createdAt: 'desc' },
			},
		},
	});
}

export async function clearCartByUserId(userId: string) {
	await prisma.cartItem.deleteMany({ where: { cart: { userId } } });
}

export async function replaceCartByUserId(
	userId: string,
	items: Array<Items[number] & { unitAtAdd?: string }>,
) {
	return prisma.$transaction(
		async tx => {
			const articles = await tx.article.findMany({
				where: {
					id: { in: items.map(i => i.articleId) },
					archivedAt: null,
				},
				select: { id: true, unit: true, name: true },
			});
			const byId = new Map(articles.map(a => [a.id, a]));
			if (
				items.some(
					i =>
						!byId.has(i.articleId) ||
						// Une ligne transférée dans son ancienne unité doit rester à vérifier.
						!validQuantity(
							i.quantity,
							i.unitAtAdd ?? byId.get(i.articleId)?.unit,
						),
				)
			)
				return null;
			const cart = await tx.cart.upsert({
				where: { userId },
				create: { userId },
				update: {},
			});
			await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
			if (items.length) {
				await tx.cartItem.createMany({
					data: items.map((item, index) => ({
						cartId: cart.id,
						articleId: item.articleId,
						quantity: item.quantity,
						unitAtAdd: item.unitAtAdd ?? byId.get(item.articleId)?.unit,
						createdAt: new Date(Date.now() - index),
					})),
				});
			}
			return getCartByUserId(userId, tx);
		},
		{ isolationLevel: 'Serializable' },
	);
}

export async function addRecipeItems(
	userId: string,
	items: Items,
): Promise<BulkCartResult> {
	const grouped = new Map<string, number>();
	for (const { articleId, quantity } of items) {
		grouped.set(articleId, (grouped.get(articleId) ?? 0) + quantity);
	}
	return prisma.$transaction(
		async tx => {
			const cart = await tx.cart.upsert({
				where: { userId },
				create: { userId },
				update: {},
				include: {
					cartItems: { where: { article: { archivedAt: null } } },
				},
			});
			const quantities = new Map(
				cart.cartItems.map(line => [line.articleId, line.quantity]),
			);
			const articles = await tx.article.findMany({
				where: { id: { in: [...grouped.keys()] }, archivedAt: null },
				select: { id: true, name: true, unit: true },
			});
			const byId = new Map(articles.map(article => [article.id, article]));
			const result: BulkCartResult = { added: [], skipped: [], errors: [] };
			for (const [articleId, quantity] of grouped) {
				const article = byId.get(articleId);
				const total = (quantities.get(articleId) ?? 0) + quantity;
				if (!article) {
					result.errors.push({
						articleId,
						reason: 'Article introuvable.',
					});
				} else if (
					unitChanged(
						cart.cartItems.find(i => i.articleId === articleId)
							?.unitAtAdd,
						article.unit,
					)
				) {
					result.errors.push({
						articleId,
						reason:
							'L’unité de ' +
							article.name +
							' a changé. Vérifiez votre panier.',
					});
				} else if (
					!validQuantity(quantity, article.unit) ||
					!validQuantity(total, article.unit)
				) {
					result.errors.push({
						articleId,
						reason:
							'Quantité invalide pour ' +
							article.name +
							'. Vérifiez votre panier.',
					});
				} else if (!quantities.has(articleId) && quantities.size >= 100) {
					result.errors.push({
						articleId,
						reason: 'Capacité maximale du panier dépassée.',
					});
				} else {
					await tx.cartItem.upsert({
						where: { cartId_articleId: { cartId: cart.id, articleId } },
						create: {
							cartId: cart.id,
							articleId,
							quantity,
							unitAtAdd: article.unit,
						},
						update: { quantity: total, unitAtAdd: article.unit },
					});
					quantities.set(articleId, total);
					result.added.push({ articleId, quantity, name: article.name });
				}
			}
			return result;
		},
		{ isolationLevel: 'Serializable' },
	);
}

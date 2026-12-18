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
				select: {
					quantity: true,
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

export async function replaceCartByUserId(userId: string, items: Items) {
	return prisma.$transaction(
		async tx => {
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
				include: { cartItems: true },
			});
			const quantities = new Map(
				cart.cartItems.map(line => [line.articleId, line.quantity]),
			);
			const articles = await tx.article.findMany({
				where: { id: { in: [...grouped.keys()] } },
				select: { id: true, name: true },
			});
			const names = new Map(
				articles.map(article => [article.id, article.name]),
			);
			const result: BulkCartResult = { added: [], skipped: [], errors: [] };
			for (const [articleId, quantity] of grouped) {
				const name = names.get(articleId);
				const total = (quantities.get(articleId) ?? 0) + quantity;
				if (!name) {
					result.errors.push({
						articleId,
						reason: 'Article introuvable.',
					});
				} else if (
					total > 99 ||
					(!quantities.has(articleId) && quantities.size >= 100)
				) {
					result.errors.push({
						articleId,
						reason: 'Capacité maximale du panier dépassée.',
					});
				} else {
					await tx.cartItem.upsert({
						where: { cartId_articleId: { cartId: cart.id, articleId } },
						create: { cartId: cart.id, articleId, quantity },
						update: { quantity: total },
					});
					quantities.set(articleId, total);
					result.added.push({ articleId, quantity, name });
				}
			}
			return result;
		},
		{ isolationLevel: 'Serializable' },
	);
}

import { validQuantity, unitChanged } from '@/lib/quantities';
import { prisma } from '@/lib/prisma';

export async function addOrUpdateCartItem(
	userId: string,
	articleId: string,
	quantity: number,
	shownUnit?: string,
) {
	return prisma.$transaction(
		async tx => {
			const article = await tx.article.findUnique({
				where: { id: articleId, archivedAt: null },
				select: { unit: true, name: true },
			});
			if (
				!article ||
				unitChanged(shownUnit, article.unit) ||
				!validQuantity(quantity, article.unit, article.name)
			)
				return false;
			const cart = await tx.cart.upsert({
				where: { userId },
				create: { userId },
				update: {},
				include: { _count: { select: { cartItems: true } } },
			});
			const where = { cartId_articleId: { cartId: cart.id, articleId } };
			if (
				cart._count.cartItems >= 100 &&
				!(await tx.cartItem.findUnique({ where }))
			)
				return false;
			await tx.cartItem.upsert({
				where,
				create: {
					cartId: cart.id,
					articleId,
					quantity,
					unitAtAdd: article.unit,
				},
				update: { quantity, unitAtAdd: article.unit },
			});
			return true;
		},
		{ isolationLevel: 'Serializable' },
	);
}

export async function removeCartItemByUserId(
	userId: string,
	articleId: string,
) {
	await prisma.cartItem.deleteMany({ where: { cart: { userId }, articleId } });
}

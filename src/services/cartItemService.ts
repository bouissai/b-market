import { prisma } from '@/lib/prisma';

export async function addOrUpdateCartItem(
	userId: string,
	articleId: string,
	quantity: number,
) {
	return prisma.$transaction(
		async tx => {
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
				create: { cartId: cart.id, articleId, quantity },
				update: { quantity },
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

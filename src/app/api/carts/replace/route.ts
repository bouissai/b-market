import { NextResponse } from 'next/server';
import { replaceCartByUserId } from '@/services/cartService';
import {
	cartFailure,
	cartOwner,
	cartIdentity,
	forbiddenCart,
	invalidCart,
} from '../responses';
import { cartLine, identifier } from '@/lib/reservation';
import { z } from 'zod';

const replacement = z
	.object({
		...cartIdentity,
		cartItems: z
			.array(cartLine.extend({ unitAtAdd: identifier.optional() }))
			.max(100)
			.refine(
				items => new Set(items.map(i => i.articleId)).size === items.length,
			),
	})
	.strict();
export async function PATCH(request: Request) {
	const owner = await cartOwner();
	if (owner instanceof NextResponse) return owner;
	const body = replacement.safeParse(await request.json().catch(() => null));
	if (!body.success) return invalidCart();
	if (body.data.userId !== owner) return forbiddenCart();
	try {
		const cart = await replaceCartByUserId(owner, body.data.cartItems);
		return cart ? NextResponse.json(cart) : invalidCart();
	} catch (error) {
		return cartFailure(error);
	}
}

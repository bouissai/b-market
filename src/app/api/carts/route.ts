import { NextResponse } from 'next/server';
import { clearCartByUserId } from '@/services/cartService';
import {
	cartFailure,
	cartIdentity,
	cartOwner,
	forbiddenCart,
	invalidCart,
} from './responses';
import { z } from 'zod';

export async function DELETE(req: Request) {
	const owner = await cartOwner();
	if (owner instanceof NextResponse) return owner;
	const body = z
		.object(cartIdentity)
		.strict()
		.safeParse(await req.json().catch(() => null));
	if (!body.success) return invalidCart();
	if (body.data.userId !== owner) return forbiddenCart();
	try {
		await clearCartByUserId(owner);
		return NextResponse.json({ cartItems: [] });
	} catch (error) {
		return cartFailure(error);
	}
}

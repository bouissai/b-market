import { NextResponse } from 'next/server';
import { getCartByUserId } from '@/services/cartService';
import { cartFailure, cartOwner, forbiddenCart } from '../responses';

export async function GET(
	_req: Request,
	{ params }: { params: Promise<{ userId: string }> },
) {
	const owner = await cartOwner();
	if (owner instanceof NextResponse) return owner;
	if ((await params).userId !== owner) return forbiddenCart();
	try {
		const cart = await getCartByUserId(owner);
		return NextResponse.json(cart ?? { cartItems: [] });
	} catch (error) {
		return cartFailure(error);
	}
}

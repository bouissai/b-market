import { NextResponse } from 'next/server';
import {
	addOrUpdateCartItem,
	removeCartItemByUserId,
} from '@/services/cartItemService';
import {
	cartFailure,
	cartOwner,
	cartIdentity,
	forbiddenCart,
	invalidCart,
} from '../responses';
import { cartLine } from '@/lib/reservation';

const item = cartLine.extend(cartIdentity);
const newItem = item.extend({ unit: cartLine.shape.articleId.optional() });
export async function POST(req: Request) {
	const owner = await cartOwner();
	if (owner instanceof NextResponse) return owner;
	const body = newItem.safeParse(await req.json().catch(() => null));
	if (!body.success) return invalidCart();
	if (body.data.userId !== owner) return forbiddenCart();
	try {
		const changed = await addOrUpdateCartItem(
			owner,
			body.data.articleId,
			body.data.quantity,
			body.data.unit,
		);
		return changed ? NextResponse.json({ ok: true }) : invalidCart();
	} catch (error) {
		return cartFailure(error);
	}
}

export async function DELETE(req: Request) {
	const owner = await cartOwner();
	if (owner instanceof NextResponse) return owner;
	const body = item
		.omit({ quantity: true })
		.safeParse(await req.json().catch(() => null));
	if (!body.success) return invalidCart();
	if (body.data.userId !== owner) return forbiddenCart();
	try {
		await removeCartItemByUserId(owner, body.data.articleId);
		return NextResponse.json({ ok: true });
	} catch (error) {
		return cartFailure(error);
	}
}

import { NextResponse } from 'next/server';
import { addRecipeItems } from '@/services/cartService';
import { cartFailure, cartOwner, invalidCart } from '../../responses';
import { bulkCartItemsSchema } from '@/lib/validations/recipe';

export async function POST(req: Request) {
	const owner = await cartOwner();
	if (owner instanceof NextResponse) return owner;
	const body = bulkCartItemsSchema.safeParse(
		await req.json().catch(() => null),
	);
	if (!body.success) return invalidCart();
	try {
		return NextResponse.json(await addRecipeItems(owner, body.data.items));
	} catch (error) {
		return cartFailure(error);
	}
}

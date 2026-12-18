import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-guards';
import { orderNumber } from '@/lib/reservation';
import { notificationStates, notifyOrder } from '@/services/orderNotifications';

type Context = { params: Promise<{ id: string }> };
async function notifications(context: Context, retry = false) {
	const session = await requireAdmin();
	if (session instanceof NextResponse) return session;
	const id = orderNumber.safeParse((await context.params).id);
	if (!id.success)
		return Response.json({ message: 'Numéro invalide.' }, { status: 400 });
	if (retry) await notifyOrder(id.data, true);
	return Response.json(await notificationStates(id.data));
}
export function GET(_: Request, context: Context) {
	return notifications(context);
}
export function POST(_: Request, context: Context) {
	return notifications(context, true);
}

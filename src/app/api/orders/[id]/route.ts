import { auth } from '@/lib/auth';
import { notifyOrder } from '@/services/orderNotifications';
import { cancelInput, editOrderInput, orderNumber } from '@/lib/reservation';
import {
	cancelReservation,
	getOrderById,
	updateOrder,
} from '@/services/orderService';
import { after, NextResponse } from 'next/server';
import { failure, orderFailure } from '../responses';

type Context = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Context) {
	const session = await auth();
	if (!session?.user?.id) return failure(401, 'Connexion requise.');
	const id = orderNumber.safeParse((await params).id);
	if (!id.success) return failure(400, 'Numéro invalide.');
	try {
		const order = await getOrderById(
			id.data,
			session.user.isAdmin ? null : session.user.id,
		);
		return order
			? NextResponse.json(order)
			: failure(404, 'Commande introuvable.');
	} catch (error) {
		return orderFailure(error);
	}
}

export async function PATCH(req: Request, { params }: Context) {
	const session = await auth();
	if (!session?.user?.id) return failure(401, 'Connexion requise.');
	const id = orderNumber.safeParse((await params).id);
	if (!id.success) return failure(400, 'Numéro invalide.');
	const body: unknown = await req.json().catch(() => null);
	try {
		if (cancelInput.safeParse(body).success) {
			await cancelReservation(id.data, session.user.id);
			after(() => notifyOrder(id.data));
			return NextResponse.json({ id: id.data, status: 'CANCELLED' });
		}
		if (!session.user.isAdmin) return failure(403, 'Accès non autorisé.');
		const changes = editOrderInput.safeParse(body);
		if (!changes.success) return failure(400, 'Modifications invalides.');
		const saved = await updateOrder(id.data, changes.data);
		after(() => notifyOrder(saved.id));
		return NextResponse.json(saved);
	} catch (error) {
		return orderFailure(error);
	}
}

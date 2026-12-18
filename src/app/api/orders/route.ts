import { auth } from '@/lib/auth';
import { notifyOrder } from '@/services/orderNotifications';
import { CGV_VERSION } from '@/lib/legal';
import {
	adminOrderInput,
	identifier,
	reservationInput,
} from '@/lib/reservation';
import {
	createOrder,
	getAllOrders,
	getOrdersByUserId,
} from '@/services/orderService';
import { after, NextResponse } from 'next/server';
import { failure, orderFailure } from './responses';

export async function GET(req: Request) {
	const session = await auth();
	if (!session?.user?.id) return failure(401, 'Connexion requise.');
	const userId = new URL(req.url).searchParams.get('userId');
	if (!session.user.isAdmin && userId !== session.user.id)
		return failure(403, 'Accès non autorisé.');
	if (userId !== null && !identifier.safeParse(userId).success)
		return failure(400, 'Compte invalide.');
	try {
		return NextResponse.json(
			userId ? await getOrdersByUserId(userId) : await getAllOrders(),
		);
	} catch (error) {
		return orderFailure(error);
	}
}

export async function POST(request: Request) {
	const session = await auth();
	if (!session?.user?.id) return failure(401, 'Connexion requise.');
	const data: unknown = await request.json().catch(() => null);

	try {
		if (data && typeof data === 'object' && 'userId' in data) {
			if (!session.user.isAdmin) return failure(403, 'Accès non autorisé.');
			const adminOrder = adminOrderInput.safeParse(data);
			if (!adminOrder.success) return failure(400, 'Commande invalide.');
			const saved = await createOrder(
				adminOrder.data.userId,
				adminOrder.data,
			);
			return NextResponse.json(saved, { status: 201 });
		}

		const reservation = reservationInput(CGV_VERSION).safeParse(data);
		if (!reservation.success)
			return failure(
				400,
				'Vérifiez votre panier et les conditions de réservation.',
			);
		const saved = await createOrder(session.user.id, reservation.data);
		// L’envoi ne doit jamais provoquer une seconde réservation en cas d’échec SMTP.
		after(() => notifyOrder(saved.id));
		return NextResponse.json({ id: saved.id }, { status: 201 });
	} catch (error) {
		return orderFailure(error);
	}
}

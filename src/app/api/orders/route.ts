import { auth } from '@/lib/auth';
import { sendMail } from '@/lib/email';
import { CGV_VERSION } from '@/lib/legal';
import {
	adminOrderInput,
	formatPrice,
	identifier,
	reservationInput,
} from '@/lib/reservation';
import { BUSINESS_INFO, SITE_URL } from '@/lib/site-seo';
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
		after(async () => {
			try {
				await sendMail({
					to: saved.customerEmail,
					subject: `B Market • Demande de réservation n°${saved.id} reçue`,
					text: [
						'Nous avons reçu votre demande de réservation sans obligation d’achat. Attendez la confirmation de la boutique avant de vous déplacer.',
						...saved.items.map(
							item =>
								`${item.quantity} × ${item.name} (${item.unit}) — ${formatPrice(item.quantity * item.price)}`,
						),
						`Total TTC estimé, remises incluses : ${formatPrice(saved.total)}.`,
						`Retrait à ${BUSINESS_INFO.address}. Origine, allergènes, poids et prix définitif à vérifier avant tout achat sur place.`,
						`Suivi et annulation avant préparation : ${SITE_URL}/order-history/${saved.id}`,
						`Conditions de réservation du ${CGV_VERSION} : ${SITE_URL}/cgv`,
						`Pour toute question, appelez le ${BUSINESS_INFO.phone}.`,
					].join('\n\n'),
				});
			} catch {
				console.error(
					'Envoi de l’accusé de réception de réservation impossible.',
				);
			}
		});
		return NextResponse.json({ id: saved.id }, { status: 201 });
	} catch (error) {
		return orderFailure(error);
	}
}

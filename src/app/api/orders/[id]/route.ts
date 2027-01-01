import { auth } from '@/lib/auth';
import { notifyOrder } from '@/services/orderNotifications';
import {
	cancelInput,
	editOrderInput,
	orderNumber,
	shortageInput,
	decisionInput,
	proposalInput,
	replacementDecisionInput,
} from '@/lib/reservation';
import {
	cancelReservation,
	answerShortage,
	proposeReplacement,
	answerReplacement,
	reportShortage,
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
		const response = replacementDecisionInput.safeParse(body);
		if (response.success) {
			const saved = await answerReplacement(
				id.data,
				session.user.id,
				response.data,
			);
			after(() => notifyOrder(saved.id));
			return NextResponse.json(saved);
		}
		const answer = decisionInput.safeParse(body);
		if (answer.success) {
			const saved = await answerShortage(
				id.data,
				session.user.id,
				answer.data.expectedVersion,
				answer.data.decision,
			);
			after(() => notifyOrder(saved.id));
			return NextResponse.json(saved);
		}
		const cancel = cancelInput.safeParse(body);
		if (cancel.success) {
			await cancelReservation(
				id.data,
				session.user.id,
				'expectedVersion' in cancel.data
					? cancel.data.expectedVersion
					: undefined,
			);
			after(() => notifyOrder(id.data));
			return NextResponse.json({ id: id.data, status: 'CANCELLED' });
		}
		if (!session.user.isAdmin) return failure(403, 'Accès non autorisé.');
		const proposal = proposalInput.safeParse(body);
		if (proposal.success) {
			const saved = await proposeReplacement(id.data, proposal.data);
			after(() => notifyOrder(saved.id));
			return NextResponse.json(saved);
		}
		const shortage = shortageInput.safeParse(body);
		if (shortage.success) {
			const saved = await reportShortage(
				id.data,
				shortage.data.expectedVersion,
				shortage.data.unavailableItemIds,
			);
			after(() => notifyOrder(saved.id));
			return NextResponse.json(saved);
		}
		const changes = editOrderInput.safeParse(body);
		if (!changes.success) return failure(400, 'Modifications invalides.');
		const saved = await updateOrder(id.data, changes.data);
		after(() => notifyOrder(saved.id));
		return NextResponse.json(saved);
	} catch (error) {
		return orderFailure(error);
	}
}

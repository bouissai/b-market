import { OrderError } from '@/services/orderService';
import { NextResponse } from 'next/server';

export function failure(status: number, message: string) {
	return NextResponse.json({ message }, { status });
}

export function orderFailure(error: unknown) {
	if (error instanceof OrderError) return failure(error.status, error.message);
	if (error && typeof error === 'object' && 'code' in error) {
		if (error.code === 'P2034' || error.code === 'P2002')
			return failure(
				409,
				'Modification concurrente. Vérifiez le panier et l’historique avant de réessayer.',
			);
		if (error.code === 'P2025') return failure(404, 'Commande introuvable.');
	}
	return failure(503, 'Le service des réservations est indisponible.');
}

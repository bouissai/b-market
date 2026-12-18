import { auth } from '@/lib/auth';
import { identifier } from '@/lib/reservation';
import { NextResponse } from 'next/server';

export async function cartOwner() {
	const session = await auth();
	return (
		session?.user?.id ||
		NextResponse.json({ message: 'Connexion requise.' }, { status: 401 })
	);
}

export function forbiddenCart() {
	return NextResponse.json(
		{ message: 'Accès non autorisé.' },
		{ status: 403 },
	);
}

export const cartIdentity = { userId: identifier };

export function invalidCart() {
	return NextResponse.json(
		{ message: 'Panier invalide. Vérifiez les articles et les quantités.' },
		{ status: 400 },
	);
}

export function cartFailure(error: unknown) {
	if (error && typeof error === 'object' && 'code' in error) {
		if (error.code === 'P2003') return invalidCart();
		if (error.code === 'P2034' || error.code === 'P2002') {
			return NextResponse.json(
				{ message: 'Le panier a changé. Réessayez.' },
				{ status: 409 },
			);
		}
	}
	return NextResponse.json(
		{ message: 'Panier indisponible.' },
		{ status: 503 },
	);
}

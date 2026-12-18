import { after, NextResponse } from 'next/server';
import { registrationSchema } from '@/types/user';
import {
	createAccount,
	findAccount,
	sendAccountLink,
} from '@/services/userService';

export async function POST(request: Request) {
	const input = registrationSchema.safeParse(
		await request.json().catch(() => null),
	);
	if (!input.success) {
		return NextResponse.json(
			{ message: 'Coordonnées invalides.' },
			{ status: 400 },
		);
	}

	try {
		const account = await findAccount(input.data.email);
		// Réponse identique et envoi différé, même si le compte existe déjà.
		after(async () => {
			if (account?.emailVerified) return;
			try {
				const recipient = account ?? (await createAccount(input.data));
				await sendAccountLink(recipient);
			} catch {
				console.error('Inscription non finalisée.');
			}
		});
		return NextResponse.json(
			{
				message:
					'Si cette adresse reste à confirmer, vous recevrez un lien pour choisir votre mot de passe. Il est valable 24 heures.',
			},
			{ status: 202 },
		);
	} catch {
		return NextResponse.json(
			{ message: 'Inscription momentanément indisponible.' },
			{ status: 503 },
		);
	}
}

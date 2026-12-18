import { NextResponse } from 'next/server';
import { activatePassword } from '@/services/userService';
import { verificationSchema } from '@/types/user';

export async function POST(request: Request) {
	const input = verificationSchema.safeParse(
		await request.json().catch(() => null),
	);
	try {
		if (
			!input.success ||
			!(await activatePassword(input.data.token, input.data.password))
		) {
			return NextResponse.json(
				{
					message:
						'Lien invalide, expiré ou déjà utilisé. Demandez un nouveau lien sur la page de connexion.',
				},
				{ status: 400 },
			);
		}
		return NextResponse.json({
			message: 'Adresse confirmée et mot de passe enregistré.',
		});
	} catch {
		return NextResponse.json(
			{ message: 'Service momentanément indisponible.' },
			{ status: 503 },
		);
	}
}

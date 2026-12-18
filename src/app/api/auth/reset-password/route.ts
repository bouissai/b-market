import { after, NextResponse } from 'next/server';
import { resetRequestSchema } from '@/types/user';
import { findAccount, sendAccountLink } from '@/services/userService';

export async function POST(request: Request) {
	const input = resetRequestSchema.safeParse(
		await request.json().catch(() => null),
	);
	if (!input.success) {
		return NextResponse.json(
			{ message: 'Adresse e-mail invalide.' },
			{ status: 400 },
		);
	}

	try {
		const account = await findAccount(input.data.email);
		after(async () => {
			if (!account) return;
			try {
				await sendAccountLink(account);
			} catch {
				console.error('Renouvellement du lien impossible.');
			}
		});
		return NextResponse.json(
			{
				message:
					'Si un compte correspond à cette adresse, vous recevrez un lien valable 24 heures. Pensez à consulter vos courriers indésirables.',
			},
			{ status: 202 },
		);
	} catch {
		return NextResponse.json(
			{ message: 'Service momentanément indisponible.' },
			{ status: 503 },
		);
	}
}

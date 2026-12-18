import { after, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-guards';
import { registrationSchema } from '@/types/user';
import {
	createAccount,
	findAccount,
	getAllUsers,
	sendAccountLink,
} from '@/services/userService';

export async function GET() {
	const adminCheck = await requireAdmin();
	if (adminCheck instanceof NextResponse) return adminCheck;

	try {
		return NextResponse.json(await getAllUsers());
	} catch {
		return NextResponse.json(
			{ message: 'Chargement impossible.' },
			{ status: 500 },
		);
	}
}

export async function POST(request: Request) {
	const adminCheck = await requireAdmin();
	if (adminCheck instanceof NextResponse) return adminCheck;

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
		if (await findAccount(input.data.email)) {
			return NextResponse.json(
				{ message: 'Cette adresse est déjà utilisée.' },
				{ status: 409 },
			);
		}
		const account = await createAccount(input.data);
		after(async () => {
			try {
				await sendAccountLink(account);
			} catch {
				console.error('Invitation non envoyée.');
			}
		});
		return NextResponse.json(account, { status: 201 });
	} catch {
		return NextResponse.json(
			{ message: 'Création impossible.' },
			{ status: 500 },
		);
	}
}

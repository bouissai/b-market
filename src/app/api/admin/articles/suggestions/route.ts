import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-guards';
import { choicesInput } from '@/lib/article-suggestions';
import {
	MissingRayon,
	publishSuggestions,
} from '@/services/articleSuggestions';

export async function POST(request: Request) {
	const session = await requireAdmin();
	if (session instanceof NextResponse) return session;
	const parsed = choicesInput.safeParse(
		await request.json().catch(() => null),
	);
	if (!parsed.success)
		return NextResponse.json(
			{
				message:
					'Sélection ou prix incorrect. Vérifiez les produits cochés.',
			},
			{ status: 400 },
		);
	try {
		const result = await publishSuggestions(prisma, parsed.data);
		return NextResponse.json(result, { status: result.added ? 201 : 200 });
	} catch (error) {
		if (error instanceof MissingRayon)
			return NextResponse.json({ message: error.message }, { status: 409 });
		return NextResponse.json(
			{
				message:
					'Publication interrompue. Actualisez le catalogue avant de réessayer.',
			},
			{ status: 503 },
		);
	}
}

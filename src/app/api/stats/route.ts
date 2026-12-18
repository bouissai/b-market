import { requireAdmin } from '@/lib/auth-guards';
import { getStats } from '@/services/statsService';
import { NextResponse } from 'next/server';
import { z } from 'zod';

export async function GET(req: Request) {
	const session = await requireAdmin();
	if (session instanceof NextResponse) return session;
	const p = z
		.enum(['today', 'week', 'month', 'year'])
		.safeParse(new URL(req.url).searchParams.get('period') ?? 'today');
	if (!p.success)
		return Response.json({ message: 'Période invalide.' }, { status: 400 });
	try {
		return Response.json(await getStats(p.data));
	} catch {
		return Response.json(
			{ message: 'Statistiques indisponibles.' },
			{ status: 503 },
		);
	}
}

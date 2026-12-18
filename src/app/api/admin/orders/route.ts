import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-guards';
import { listQueue, orderPulse } from '@/services/orderQueue';
import { queueKey } from '@/lib/order-flow';
import { z } from 'zod';

export async function GET() {
	const session = await requireAdmin();
	if (session instanceof NextResponse) return session;
	return Response.json(await orderPulse());
}

// Ne pas inscrire les noms ou numéros recherchés dans les URL et les journaux.
const query = z
	.object({
		q: z.string().trim().max(80),
		key: z.string().max(20),
		page: z.number().int().min(1).max(100000),
	})
	.strict();
export async function POST(request: Request) {
	const session = await requireAdmin();
	if (session instanceof NextResponse) return session;
	const parsed = query.safeParse(await request.json().catch(() => null));
	if (!parsed.success)
		return Response.json({ message: 'Filtres incorrects.' }, { status: 400 });
	const { key, q, page } = parsed.data;
	return Response.json(await listQueue(queueKey(key), q, page));
}

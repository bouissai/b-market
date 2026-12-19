import { requireAdmin } from '@/lib/auth-guards';
import { after, NextResponse } from 'next/server';
import { staffRoast } from '@/lib/rotisserie';
import { roastBoard } from '@/services/rotisserie';
import { saveRoast } from '@/services/roastRequest';
export async function GET() {
	const session = await requireAdmin();
	if (session instanceof NextResponse) return session;
	return Response.json(await roastBoard(true, session.user.id));
}
export async function POST(request: Request) {
	const session = await requireAdmin();
	if (session instanceof NextResponse) return session;
	const input = staffRoast.safeParse(await request.json().catch(() => null));
	if (!input.success)
		return Response.json(
			{ message: 'Vérifiez les coordonnées, le prix et les quantités.' },
			{ status: 400 },
		);
	return saveRoast(input.data, { id: session.user.id, staff: true }, after);
}

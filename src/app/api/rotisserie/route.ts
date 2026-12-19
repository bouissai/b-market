import { auth } from '@/lib/auth';
import { after } from 'next/server';
import { onlineRoast } from '@/lib/rotisserie';
import { roastBoard } from '@/services/rotisserie';
import { saveRoast } from '@/services/roastRequest';

export async function GET(request: Request) {
	if (new URL(request.url).searchParams.has('vitrine'))
		return Response.json(await roastBoard(false, undefined, true));
	const session = await auth();
	return Response.json(await roastBoard(false, session?.user?.id));
}
export async function POST(request: Request) {
	const session = await auth();
	if (!session?.user?.id)
		return Response.json({ message: 'Connexion requise.' }, { status: 401 });
	const input = onlineRoast.safeParse(await request.json().catch(() => null));
	if (!input.success)
		return Response.json(
			{ message: 'Vérifiez votre réservation puis actualisez la page.' },
			{ status: 400 },
		);
	return saveRoast(input.data, { id: session.user.id, staff: false }, after);
}

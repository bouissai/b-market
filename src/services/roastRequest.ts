import { Prisma } from '@prisma/client';
import type { StaffRoast, OnlineRoast } from '@/lib/rotisserie';
import { changeRoast, RoastError } from './rotisserie';
import { notifyRoast } from './roastMail';
export async function saveRoast(
	input: StaffRoast | OnlineRoast,
	actor: { id: string; staff: boolean },
	after: typeof import('next/server').after,
) {
	try {
		const ids = await changeRoast(input, actor);
		if (ids.length) after(() => notifyRoast(ids));
		return Response.json({ ok: true });
	} catch (e) {
		if (e instanceof RoastError)
			return Response.json({ message: e.message }, { status: e.status });
		if (
			e instanceof Prisma.PrismaClientKnownRequestError &&
			['P2002', 'P2034'].includes(e.code)
		)
			return Response.json(
				{
					message:
						'Action déjà prise en compte ou service modifié. Vérifiez le stock.',
				},
				{ status: 409 },
			);
		return Response.json(
			{
				message:
					'Enregistrement incertain. Vérifiez la liste avant de réessayer.',
			},
			{ status: 503 },
		);
	}
}

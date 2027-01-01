import { auth } from '@/lib/auth';
import { publicAccount } from '@/lib/auth-security';
import { prisma } from '@/lib/prisma';

export async function GET() {
	const session = await auth();
	if (!session?.user?.id)
		return Response.json({ message: 'Connexion requise.' }, { status: 401 });
	try {
		const article = { select: { name: true, unit: true } };
		const account = await prisma.user.findUnique({
			where: { id: session.user.id },
			select: {
				...publicAccount,
				canReserve: true,
				createdAt: true,
				emailVerified: true,
				cart: {
					select: {
						cartItems: {
							select: { quantity: true, unitAtAdd: true, article },
						},
					},
				},
				roastBookings: {
					select: {
						day: true,
						channel: true,
						qty: true,
						priceCents: true,
						pickup: true,
						state: true,
						name: true,
						phone: true,
						createdAt: true,
					},
				},
				orders: {
					orderBy: { createdAt: 'desc' },
					select: {
						id: true,
						status: true,
						online: true,
						promoDiscountAtOrder: true,
						customerNote: true,
						note: true,
						firstname: true,
						lastname: true,
						phone: true,
						email: true,
						total: true,
						createdAt: true,
						replacements: { orderBy: { createdAt: 'desc' } },
						items: {
							select: {
								quantity: true,
								price: true,
								unitAtOrder: true,
								nameAtOrder: true,
								unavailable: true,
								article,
							},
						},
					},
				},
			},
		});
		if (!account)
			return Response.json(
				{ message: 'Compte introuvable.' },
				{ status: 404 },
			);
		return Response.json(account, {
			headers: {
				'Content-Disposition':
					'attachment; filename="bmarket-mes-donnees.json"',
				'Cache-Control': 'private, no-store',
				'Cross-Origin-Resource-Policy': 'same-origin',
			},
		});
	} catch {
		return Response.json(
			{ message: 'Export momentanément indisponible.' },
			{ status: 503 },
		);
	}
}

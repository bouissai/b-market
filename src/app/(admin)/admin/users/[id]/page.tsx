import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import OrderStatusBadge from '@/components/admin/orderAdmin/badge';
import {
	ActivationHelp,
	ReservationAccess,
} from '@/components/admin/userAdmin/reservation-access';
import { auth } from '@/lib/auth';
import { adminAccount } from '@/lib/auth-security';
import { prisma } from '@/lib/prisma';
import { formatPrice } from '@/lib/reservation';
import type { OrderStatusKey } from '@/types/order';

const date = new Intl.DateTimeFormat('fr-FR', {
	timeZone: 'Europe/Paris',
	dateStyle: 'medium',
});

export default async function UserDetailsPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const session = await auth();
	if (!session?.user) redirect('/auth');
	if (!session.user.isAdmin) redirect('/');
	const account = await prisma.user.findUnique({
		where: { id: (await params).id },
		select: {
			...adminAccount,
			orders: {
				orderBy: { createdAt: 'desc' },
				select: { id: true, total: true, status: true, createdAt: true },
			},
		},
	});
	if (!account) notFound();
	const { orders, ...user } = account;

	return (
		<div className="px-4 sm:px-7 py-7 space-y-7 max-w-4xl w-full mx-auto">
			<Link
				className="inline-flex items-center gap-2 hover:underline text-sm"
				href="/admin/users">
				<ArrowLeft size={16} aria-hidden /> Clients et comptes
			</Link>
			<header className="space-y-2 break-words">
				<h1 className="font-extrabold text-3xl">
					{user.firstname} {user.lastname}
				</h1>
				<p>{user.email}</p>
				{user.phone && <p>{user.phone}</p>}
				<p className="text-sm text-stone-700">
					Compte créé le {date.format(user.createdAt)}
				</p>
			</header>
			<section className="border-y py-6 space-y-3">
				<h2 className="font-bold text-xl">Réservation en ligne</h2>
				<ReservationAccess user={user} />
				{!user.emailVerified && <ActivationHelp />}
			</section>
			<section className="space-y-3">
				<h2 className="text-xl font-bold">Commandes</h2>
				{orders.length ? (
					<ul className="divide-y border-y">
						{orders.map(order => (
							<li key={order.id}>
								<Link
									href={'/admin/orders/' + order.id}
									className="flex flex-wrap items-center justify-between gap-3 py-4 hover:bg-stone-100">
									<span className="font-semibold">
										N°{order.id} · {date.format(order.createdAt)}{' '}
										<ArrowUpRight
											size={16}
											className="inline"
											aria-hidden
										/>
									</span>
									<OrderStatusBadge
										status={order.status as OrderStatusKey}
									/>
									<span className="text-sm tabular-nums">
										Estimation TTC · {formatPrice(order.total)}
									</span>
								</Link>
							</li>
						))}
					</ul>
				) : (
					<p>Aucune commande enregistrée.</p>
				)}
			</section>
		</div>
	);
}

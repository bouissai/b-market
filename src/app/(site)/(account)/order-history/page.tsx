import Link from 'next/link';
import { loginLink } from '@/lib/login-target';
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { getOrdersByUserId } from '@/services/orderService';
import { Commandes } from '@/components/site/compte/commandes';
import type { Metadata } from 'next';

export const metadata: Metadata = {
	title: 'Mes réservations',
	robots: { index: false, follow: false },
};

export default async function OrderHistoryPage() {
	const session = await auth();
	if (!session?.user?.id) redirect(loginLink('/order-history'));
	const orders = await getOrdersByUserId(session.user.id);
	return (
		<div className="mx-auto max-w-3xl px-5 py-12">
			<Link
				href="/rotisserie"
				className="block text-accent underline underline-offset-4 font-bold mb-6">
				Suivre mes poulets rôtis du jour
			</Link>
			<Commandes ordersDetails={orders} />
		</div>
	);
}

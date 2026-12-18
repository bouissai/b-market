import { loginLink } from '@/lib/login-target';
import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { orderNumber } from '@/lib/reservation';
import { getOrderById } from '@/services/orderService';
import { OrderDetail } from '@/components/site/compte/order-detail';
import type { Metadata } from 'next';

export const metadata: Metadata = {
	title: 'Ma réservation',
	robots: { index: false, follow: false },
};

export default async function OrderDetailPage({
	params,
}: {
	params: Promise<{ orderId: string }>;
}) {
	const session = await auth();
	if (!session?.user?.id)
		redirect(loginLink('/order-history/' + (await params).orderId));
	const id = orderNumber.safeParse((await params).orderId);
	if (!id.success) notFound();
	const order = await getOrderById(id.data, session.user.id);
	if (!order) notFound();
	return <OrderDetail order={order} />;
}

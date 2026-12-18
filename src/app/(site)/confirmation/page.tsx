import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { orderNumber } from '@/lib/reservation';
import { getOrderById } from '@/services/orderService';
import { OrderDetail } from '@/components/site/compte/order-detail';
import type { Metadata } from 'next';

export const metadata: Metadata = {
	title: 'Suivi de ma demande',
	robots: { index: false, follow: false },
};

export default async function ConfirmationPage({
	searchParams,
}: {
	searchParams: Promise<{ id?: string | string[] }>;
}) {
	const session = await auth();
	if (!session?.user?.id) redirect('/auth');
	const id = orderNumber.safeParse((await searchParams).id);
	if (!id.success) redirect('/order-history');
	const order = await getOrderById(id.data, session.user.id);
	if (!order) notFound();
	return <OrderDetail order={order} receipt />;
}

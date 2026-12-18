import { loginLink } from '@/lib/login-target';
import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { orderNumber } from '@/lib/reservation';
import { getOrderById } from '@/services/orderService';
import { notificationStates } from '@/services/orderNotifications';
import { Preparation } from '@/components/admin/orderAdmin/preparation';

export const metadata = { title: 'Bon de préparation · Administration' };
export default async function OrderPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const session = await auth();
	if (!session?.user)
		redirect(loginLink('/admin/orders/' + (await params).id));
	if (!session.user.isAdmin) redirect('/');
	const parsed = orderNumber.safeParse((await params).id);
	if (!parsed.success) notFound();
	const order = await getOrderById(parsed.data, null);
	if (!order) notFound();
	return (
		<Preparation
			order={order}
			notifications={await notificationStates(order.id)}
		/>
	);
}

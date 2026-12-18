import OrdersManagementContent from '@/components/admin/orderAdmin/OrdersManagementContent';
import { Suspense } from 'react';
export const metadata = { title: 'Commandes · Administration' };
export default function OrdersPage() {
	return (
		<Suspense fallback={<p>Chargement des commandes…</p>}>
			<OrdersManagementContent />
		</Suspense>
	);
}

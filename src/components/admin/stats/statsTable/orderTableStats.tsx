'use client';
import { OrderTable } from '@/components/admin/orderAdmin/orderTable';
import {
	useOrderQueue,
	useLiveOrders,
} from '@/components/admin/orderAdmin/live-orders';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
export function OrderTableStats() {
	const { data, failed } = useOrderQueue('all', '', 1);
	const { refresh } = useLiveOrders();
	return (
		<Card className="lg:col-span-2 min-w-0">
			<CardHeader className="flex flex-row items-baseline flex-wrap justify-between gap-2">
				<CardTitle>Commandes récentes</CardTitle>
				<Link href="/admin/orders?status=all" className="text-sm underline">
					Tout voir
				</Link>
			</CardHeader>
			<CardContent>
				{failed ? (
					<button className="underline" onClick={refresh}>
						Recharger les commandes
					</button>
				) : !data ? (
					<p>Chargement…</p>
				) : data.orders.length ? (
					<OrderTable compact data={data.orders.slice(0, 5)} />
				) : (
					<p className="text-sm text-stone-700">
						Aucune commande enregistrée.
					</p>
				)}
			</CardContent>
		</Card>
	);
}

import { StatsResponse } from '@/types/stats';
import { ShoppingCart } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export function OrdersCount(stats: StatsResponse | null) {
	if (!stats) return null;
	return (
		<Card>
			<CardHeader className="p-4 flex flex-row items-center justify-between pb-2">
				<CardTitle className="text-sm font-medium">
					Demandes reçues
				</CardTitle>
				<ShoppingCart className="h-4 w-4 text-muted-foreground" />
			</CardHeader>
			<CardContent className="px-4 pb-4">
				<div className="text-2xl font-bold">{stats?.totalOrders}</div>
				<p className="text-xs text-muted-foreground flex items-center mt-1">
					{stats?.ordersByStatus.find(s => s.status === 'CANCELLED')
						?.count ?? 0}{' '}
					annulation(s)
				</p>
			</CardContent>
		</Card>
	);
}

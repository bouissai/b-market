import type { StatsResponse } from '@/types/stats';
import { Euro } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatPrice } from '@/lib/reservation';
export function Revenue({ totalRevenue, pickups }: StatsResponse) {
	return (
		<Card>
			<CardHeader className="p-4 flex flex-row items-center justify-between pb-2">
				<CardTitle className="text-sm font-medium">
					Retraits estimés
				</CardTitle>
				<Euro className="h-4 w-4 text-muted-foreground" />
			</CardHeader>
			<CardContent className="px-4 pb-4">
				<div className="text-xl sm:text-2xl font-bold break-words">
					{formatPrice(totalRevenue)}
				</div>
				<p className="text-xs text-stone-700 mt-1">
					{pickups} retrait{pickups === 1 ? '' : 's'}
				</p>
			</CardContent>
		</Card>
	);
}

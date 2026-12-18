import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { formatPrice } from '@/lib/reservation';
import type { StatsResponse } from '@/types/stats';
export function RevenueGrowth({
	revenueGrowth,
	revenueByPeriod,
}: StatsResponse) {
	const peak = Math.max(1, ...revenueByPeriod.map(p => p.revenue));
	return (
		<Card className="min-w-0">
			<CardHeader>
				<CardTitle>Évolution des retraits</CardTitle>
				<CardDescription>
					{revenueGrowth != null
						? (revenueGrowth > 0 ? '+' : '') +
							revenueGrowth.toLocaleString('fr-FR') +
							' % sur la période précédente'
						: 'Montants estimés à la date du retrait'}
				</CardDescription>
			</CardHeader>
			<CardContent>
				{revenueByPeriod.length ? (
					<ul className="space-y-4">
						{revenueByPeriod.map(p => (
							<li key={p.name}>
								<div className="flex items-center justify-between text-sm font-bold gap-2">
									<span>{p.name}</span>
									<span>{formatPrice(p.revenue)}</span>
								</div>
								<div className="mt-1 h-2.5 bg-muted overflow-hidden rounded-full">
									<div
										className="h-full bg-[#9c6133] rounded-full"
										style={{ width: (p.revenue / peak) * 100 + '%' }}
									/>
								</div>
							</li>
						))}
					</ul>
				) : (
					<p className="text-sm">Aucun retrait sur cette période.</p>
				)}
			</CardContent>
		</Card>
	);
}

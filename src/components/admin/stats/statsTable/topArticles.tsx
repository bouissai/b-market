'use client';

import { displayQuantity } from '@/lib/order-flow';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { StatsResponse } from '@/types/stats';
import { ChartBarStacked, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function TopArticles(stats: StatsResponse | null) {
	const router = useRouter();

	return (
		<Card className="col-span-1">
			<CardHeader>
				<CardTitle>Produits populaires</CardTitle>
				<CardDescription>Quantités retirées en boutique</CardDescription>
			</CardHeader>
			<CardContent>
				<div className="space-y-4">
					{!stats?.topProducts.length && (
						<p className="text-sm">Aucun retrait sur cette période.</p>
					)}
					{stats?.topProducts.map((product, index) => (
						<div
							key={product.id + '|' + product.unit}
							className="flex items-center justify-between gap-2 border-b pb-4 last:border-0 last:pb-0">
							<div className="flex items-center gap-2 min-w-0 break-words">
								<div className="flex items-center justify-center w-8 h-8 shrink-0 rounded-full bg-muted text-sm font-medium">
									{index + 1}
								</div>
								<div>
									<div className="font-medium">{product.name}</div>
									<div className="text-xs text-muted-foreground mt-1">
										<span className="flex items-center">
											<ChartBarStacked className="h-3 w-3 mr-1" />{' '}
											Rayon · {product.categoryName}
										</span>
									</div>
								</div>
							</div>
							<div className="text-right shrink-0">
								<div className="font-medium">
									{displayQuantity(
										product.totalQuantity,
										product.unit,
									)}
								</div>
								<div className="text-xs text-muted-foreground mt-1">
									{product.totalRevenue.toLocaleString('fr-FR')} €
								</div>
							</div>
						</div>
					))}
				</div>
			</CardContent>
			<CardFooter className="border-t pt-4">
				<Button
					variant="outline"
					className="w-full"
					onClick={() => router.push('/admin/article')}>
					<Plus className="h-4 w-4 mr-2" /> Gérer les produits
				</Button>
			</CardFooter>
		</Card>
	);
}

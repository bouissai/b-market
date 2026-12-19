'use client';

import {
	LiveOverview,
	useLiveOrders,
} from '@/components/admin/orderAdmin/live-orders';
import { AverageOrderValue } from '@/components/admin/stats/statsCard/averageOrderValue';
import { CustomersCount } from '@/components/admin/stats/statsCard/customerscount';
import { OrdersCount } from '@/components/admin/stats/statsCard/orderscount';
import { Revenue } from '@/components/admin/stats/statsCard/revenue';
import { EmptyState } from '@/components/admin/stats/statsFallBackUI/EmptyState';
import { ErrorState } from '@/components/admin/stats/statsFallBackUI/ErrorState';
import { LoadingState } from '@/components/admin/stats/statsFallBackUI/LoadingState';
import { RevenueDistibutionByCategory } from '@/components/admin/stats/statsGraph/revenueDistibutionByCategory';
import { RevenueGrowth } from '@/components/admin/stats/statsGraph/revenuegrowth';
import { OrderShortCut } from '@/components/admin/stats/statsShortcut/orderShortCut';
import { OrderTableStats } from '@/components/admin/stats/statsTable/orderTableStats';
import { TopArticles } from '@/components/admin/stats/statsTable/topArticles';
import { Button } from '@/components/ui/button';

import { toast } from '@/hooks/use-toast';
import { useStatsStore } from '@/store/useStatsStore';
import { StatsPeriod } from '@/types/stats';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { useEffect } from 'react';

export default function AdminHome() {
	const { pulse, refresh } = useLiveOrders();
	const { stats, isLoading, error, period, setPeriod, loadStats } =
		useStatsStore();
	useEffect(() => {
		loadStats(period);
	}, [period, loadStats, pulse?.revision]);

	const totalCatRevenue =
		stats?.topCategories.reduce(
			(acc, category) => acc + category.totalRevenue,
			0,
		) ?? 0;

	const handleRefresh = async () => {
		refresh();
		const success = await loadStats(period);
		if (!success) return;
		toast({
			title: 'Actualisé',
			description: 'Les données du tableau de bord ont été actualisées.',
		});
	};

	if (isLoading && !stats) {
		return <LoadingState />;
	}

	if (error) {
		return <ErrorState error={error} handleRefresh={handleRefresh} />;
	}

	if (!stats) {
		return <EmptyState handleRefresh={handleRefresh} />;
	}

	return (
		<div className="p-4 sm:p-6 max-w-[1500px] mx-auto w-full">
			<LiveOverview />
			<nav className="flex flex-wrap gap-x-6 gap-y-2 mb-4 text-sm font-bold text-amber-900 underline underline-offset-4">
				<Link href="/admin/audience">Voir la fréquentation</Link>
				<Link href="/admin/rotisserie">Gérer la rôtisserie</Link>
			</nav>
			<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
				<div>
					<h1 className="text-2xl font-bold">Tableau de bord</h1>
					<p className="text-sm mt-2 max-w-xl text-stone-700">
						Les montants sont estimés à partir des commandes retirées. Le
						prix final est fixé en caisse.
					</p>
				</div>
				<div className="flex gap-2">
					<Button variant="outline" size="sm" onClick={handleRefresh}>
						<RefreshCw className="mr-2 h-4 w-4" /> Actualiser
					</Button>
				</div>
			</div>
			<div
				role="group"
				aria-label="Période des statistiques"
				className="rounded-lg flex flex-wrap gap-1 mb-6">
				{(
					[
						['today', 'Aujourd’hui'],
						['week', 'Cette semaine'],
						['month', 'Ce mois'],
						['year', 'Cette année'],
					] as const
				).map(([v, label]) => (
					<button
						type="button"
						className={
							'min-h-10 rounded-md px-3 text-sm font-bold ' +
							(period === v
								? 'bg-stone-900 text-white'
								: 'border hover:bg-stone-100')
						}
						aria-pressed={period === v}
						key={v}
						onClick={() => setPeriod(v as StatsPeriod)}>
						{label}
					</button>
				))}
			</div>
			{/* Cartes de statistiques */}
			<div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-6">
				<Revenue {...stats} />
				<OrdersCount {...stats} />
				<CustomersCount {...stats} />
				<AverageOrderValue {...stats} />
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
				<RevenueGrowth {...stats} />
				<RevenueDistibutionByCategory
					stats={stats}
					totalCatRevenue={totalCatRevenue as number}
				/>
			</div>

			{/* Commandes récentes, produits populaires et actions */}
			<div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
				<OrderTableStats />
				<TopArticles {...stats} />
			</div>

			<OrderShortCut />
		</div>
	);
}

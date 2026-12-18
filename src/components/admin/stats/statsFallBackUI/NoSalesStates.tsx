import type { StatsPeriod } from '@/types/stats';
export function NoSalesStates({ period }: { period: StatsPeriod }) {
	const labels = {
		today: 'aujourd’hui',
		week: 'cette semaine',
		month: 'ce mois-ci',
		year: 'cette année',
	};
	return (
		<p className="text-sm">
			Aucun montant à répartir{' '}
			{period ? labels[period] : 'sur cette période'}.
		</p>
	);
}

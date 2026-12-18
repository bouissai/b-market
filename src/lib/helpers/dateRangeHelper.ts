import { calendarDay, parisClock } from '../opening-hours';
import type { DateRange, StatsPeriod } from '@/types/stats';

function midnight(day: string) {
	const utc = new Date(day + 'T00:00:00Z');
	// À 00:00 UTC, l'heure civile à Paris donne le décalage de minuit,
	// y compris les dimanches de changement d'heure.
	return new Date(
		utc.getTime() - Number(parisClock(utc).time.slice(0, 2)) * 3600000,
	);
}
export function calculateDateRanges(
	period: StatsPeriod,
	now = new Date(),
): { current: DateRange; previous: DateRange } | null {
	const { day } = parisClock(now);
	const { index } = calendarDay(day, 0);
	const start =
		period === 'today'
			? day
			: period === 'week'
				? calendarDay(day, -((index + 6) % 7)).date
				: period === 'month'
					? day.slice(0, 7) + '-01'
					: period === 'year'
						? day.slice(0, 4) + '-01-01'
						: null;
	if (!start) return null;
	const startDate = midnight(start);
	const endDate = new Date(midnight(calendarDay(day, 1).date).getTime() - 1);
	const length =
		Math.round((Date.parse(day) - Date.parse(start)) / 86400000) + 1;
	return {
		current: { startDate, endDate },
		previous: {
			startDate: midnight(calendarDay(start, -length).date),
			endDate: new Date(startDate.getTime() - 1),
		},
	};
}

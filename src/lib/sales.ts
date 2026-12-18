import { lineCents } from '@/lib/quantities';
import type { ProductStats, StatsPeriod } from '@/types/stats';
import { calendarDay, parisClock } from './opening-hours';

interface Pickup {
	total: number;
	updatedAt: Date;
	items: Array<{
		unitAtOrder?: string | null;
		nameAtOrder?: string | null;
		price: number;
		quantity: number;
		article: {
			id: string;
			name: string;
			image: string;
			unit: string;
			price: number;
			category: { name: string };
		};
	}>;
}
const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const months = [
	'Janv.',
	'Févr.',
	'Mars',
	'Avr.',
	'Mai',
	'Juin',
	'Juil.',
	'Août',
	'Sept.',
	'Oct.',
	'Nov.',
	'Déc.',
];
function bucket(period: StatsPeriod, instant: Date) {
	const { day, time } = parisClock(instant);
	if (period === 'today')
		return time < '12:30'
			? 'Matin'
			: time < '17:00'
				? 'Midi et après-midi'
				: 'Soir';
	if (period === 'week') return dayNames[calendarDay(day, 0).index];
	if (period === 'month')
		return 'Semaine ' + Math.ceil(Number(day.slice(8)) / 7);
	return months[Number(day.slice(5, 7)) - 1];
}
export function summarizePickups(rows: Pickup[], period: StatsPeriod) {
	const categories = new Map<string, number>();
	const products = new Map<string, ProductStats>();
	const dates = new Map<string, number>();
	let total = 0;
	for (const row of rows) {
		const cents = Math.round(row.total * 100);
		total += cents;
		const date = bucket(period, row.updatedAt);
		dates.set(date, (dates.get(date) ?? 0) + cents);
		const amounts = row.items.map(i => lineCents(i.price, i.quantity));
		const gross = amounts.reduce((sum, c) => sum + c, 0);
		// Répartir les remises sur les lignes et arrondir en centimes cumulés.
		let cumulative = 0,
			allocated = 0;
		row.items.forEach(
			({ article: a, quantity, unitAtOrder, nameAtOrder }, i) => {
				cumulative += amounts[i];
				const next = gross ? Math.round((cumulative / gross) * cents) : 0;
				const share = next - allocated;
				allocated = next;
				const name = a.category.name;
				categories.set(name, (categories.get(name) ?? 0) + share);
				const unit = unitAtOrder ?? a.unit;
				const key = a.id + '|' + unit.toLowerCase();
				const old = products.get(key);
				products.set(key, {
					id: a.id,
					name: nameAtOrder ?? a.name,
					price: a.price,
					image: a.image,
					unit,
					categoryName: name,
					totalQuantity: (old?.totalQuantity ?? 0) + quantity,
					totalRevenue: (old?.totalRevenue ?? 0) + share,
				});
			},
		);
	}
	const details = Array.from(products.values(), p => ({
		...p,
		totalRevenue: p.totalRevenue / 100,
	}));
	return {
		pickups: rows.length,
		totalRevenue: total / 100,
		averageOrderValue: rows.length
			? Math.round(total / rows.length) / 100
			: 0,
		topProducts: details
			.toSorted((a, b) => b.totalQuantity - a.totalQuantity)
			.slice(0, 5),
		topRevenueProducts: details
			.toSorted((a, b) => b.totalRevenue - a.totalRevenue)
			.slice(0, 5),
		topCategories: Array.from(categories, ([name, amount]) => ({
			name,
			totalRevenue: amount / 100,
		})).sort((a, b) => b.totalRevenue - a.totalRevenue),
		revenueByPeriod: Array.from(dates, ([name, amount]) => ({
			name,
			revenue: amount / 100,
		})),
	};
}

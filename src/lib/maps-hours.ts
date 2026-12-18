import { z } from 'zod';
import { type Calendar, calendarDay } from './opening-hours';

const point = z.object({
	date: z.object({
		year: z.number().int().min(2000).max(9999),
		month: z.number().int().min(1).max(12),
		day: z.number().int().min(1).max(31),
	}),
	hour: z.number().int().min(0).max(23).default(0),
	minute: z.number().int().min(0).max(59).default(0),
});
const details = z.object({
	googleMapsUri: z.string(),
	currentOpeningHours: z.object({
		periods: z.array(z.object({ open: point, close: point })).max(49),
	}),
	attributions: z.array(z.unknown()).max(0).optional(),
});
function digits(value: number) {
	return value.toString().padStart(2, '0');
}
function parsePoint(p: z.infer<typeof point>) {
	const { year, month, day } = p.date;
	return {
		day: [year, digits(month), digits(day)].join('-'),
		time: digits(p.hour) + ':' + digits(p.minute),
	};
}

export function nextSevenDays(day: string) {
	return Array.from({ length: 7 }, (_, i) => calendarDay(day, i));
}

// Uniquement les plages datées de la fiche du magasin. En cas de réponse
// partielle ou non prise en charge, garder les horaires fournis par la boutique.
export function mapsHours(raw: unknown, day: string): Calendar | null {
	const parsed = details.safeParse(raw);
	if (!parsed.success) return null;
	const { data } = parsed;
	if (!URL.canParse(data.googleMapsUri)) return null;
	const location = new URL(data.googleMapsUri);
	if (
		location.origin !== 'https://maps.google.com' ||
		location.searchParams.get('cid') !== '16162639084201931500'
	)
		return null;
	const week: Calendar = Object.fromEntries(
		nextSevenDays(day).map(d => [d.date, []]),
	);
	for (const p of data.currentOpeningHours.periods) {
		const open = parsePoint(p.open);
		const close = parsePoint(p.close);
		if (!week[open.day] || open.day !== close.day || open.time >= close.time)
			return null;
		week[open.day].push({ opens: open.time, closes: close.time });
	}
	for (const periods of Object.values(week)) {
		periods.sort((a, b) => a.opens.localeCompare(b.opens));
		if (periods.some((p, i) => i > 0 && periods[i - 1].closes > p.opens))
			return null;
	}
	return week;
}

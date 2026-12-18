export const HOURS = [
	{ opens: '09:00', closes: '12:30' },
	{ opens: '15:30', closes: '19:00' },
];
export const DAYS = [
	'Tuesday',
	'Wednesday',
	'Thursday',
	'Friday',
	'Saturday',
	'Sunday',
];
export const OPEN_DAYS = 'Du mardi au dimanche';
export const CLOSED_DAY = 'Fermé le lundi';
export const PARIS = 'Europe/Paris';
export type Period = { opens: string; closes: string };
export type Calendar = Record<string, Period[]>;

const formatter = new Intl.DateTimeFormat('en-GB', {
	timeZone: PARIS,
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
	hour: '2-digit',
	minute: '2-digit',
	hourCycle: 'h23',
});
const weekday = new Intl.DateTimeFormat('fr-FR', {
	weekday: 'long',
	timeZone: 'UTC',
});
export function parisClock(date: Date) {
	const parts = Object.fromEntries(
		formatter.formatToParts(date).map(({ type, value }) => [type, value]),
	);
	return {
		day: [parts.year, parts.month, parts.day].join('-'),
		time: parts.hour + ':' + parts.minute,
	};
}
// Le décalage d'une date civile n'est pas nécessairement de 24 heures à Paris.
export function calendarDay(day: string, offset: number) {
	const dt = new Date(day + 'T12:00:00Z');
	dt.setUTCDate(dt.getUTCDate() + offset);
	return {
		date: dt.toISOString().slice(0, 10),
		label: weekday.format(dt),
		index: dt.getUTCDay(),
	};
}
export function nextSevenDays(day: string) {
	return Array.from({ length: 7 }, (_, i) => calendarDay(day, i));
}
export function openingWeek(day: string, calendar?: Calendar) {
	const days = nextSevenDays(day);
	// À minuit, le calendrier précédent contient encore six des sept dates.
	// Un tableau vide signifie « fermé », une date absente rend la semaine incomplète.
	const live =
		calendar && days.every(d => Array.isArray(calendar[d.date]))
			? calendar
			: undefined;
	return { days, live };
}
export function regularHours(day: number) {
	return day === 1 ? [] : HOURS;
}
export function timeLabel(time: string) {
	const [hour, mins] = time.split(':');
	return Number(hour) + ' h' + (mins === '00' ? '' : ' ' + mins);
}
export function periodLabel(periods: Period[]) {
	return (
		periods
			.map(p => timeLabel(p.opens) + ' – ' + timeLabel(p.closes))
			.join(' et ') || 'Fermé'
	);
}
export const HOURS_LABEL = periodLabel(HOURS);
export function openingStatus(date: Date, calendar?: Calendar) {
	const { day, time } = parisClock(date);
	for (let offset = 0; offset <= 7; offset++) {
		const dt = calendarDay(day, offset);
		const periods = calendar?.[dt.date] ?? regularHours(dt.index);
		for (const period of periods) {
			if (offset === 0 && time >= period.closes) continue;
			if (offset === 0 && time >= period.opens)
				return {
					open: true,
					label: 'Ouvert jusqu’à ' + timeLabel(period.closes),
				};
			const when =
				offset === 0 ? '' : offset === 1 ? 'demain ' : dt.label + ' ';
			return {
				open: false,
				label: 'Ouvre ' + when + 'à ' + timeLabel(period.opens),
			};
		}
	}
	return { open: false, label: 'Fermé' };
}

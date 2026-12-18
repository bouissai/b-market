import { HOURS } from './site-seo';

const formatter = new Intl.DateTimeFormat('en-GB', {
	timeZone: 'Europe/Paris',
	weekday: 'short',
	hour: '2-digit',
	minute: '2-digit',
	hourCycle: 'h23',
});

function readable(time: string) {
	const [hour, mins] = time.split(':');
	return Number(hour) + ' h' + (mins === '00' ? '' : ' ' + mins);
}

export function openingStatus(date: Date) {
	const parts = Object.fromEntries(
		formatter.formatToParts(date).map(({ type, value }) => [type, value]),
	);
	const time = parts.hour + ':' + parts.minute;
	const morning = readable(HOURS[0].opens);
	if (parts.weekday !== 'Mon') {
		for (const { opens, closes } of HOURS) {
			if (time < opens)
				return { open: false, label: 'Ouvre à ' + readable(opens) };
			if (time < closes)
				return { open: true, label: 'Ouvert jusqu’à ' + readable(closes) };
		}
	}
	return {
		open: false,
		label:
			'Ouvre ' +
			(parts.weekday === 'Sun' ? 'mardi' : 'demain') +
			' à ' +
			morning,
	};
}

'use client';
import { useEffect, useState } from 'react';
import {
	openingWeek,
	parisClock,
	periodLabel,
	regularHours,
	type Calendar,
} from '@/lib/opening-hours';
import { MAP_LINK } from '@/lib/site-seo';
import { OpeningStatus } from '../opening-status';
import { ExternalLink } from 'lucide-react';

const dateLabel = new Intl.DateTimeFormat('fr-FR', {
	timeZone: 'UTC',
	day: 'numeric',
	month: 'short',
});
export function OpeningWeek({ initial }: { initial: string }) {
	const [day, setDay] = useState(() => parisClock(new Date(initial)).day);
	const [calendar, setCalendar] = useState<Calendar>();
	useEffect(() => {
		const refreshDate = () => setDay(parisClock(new Date()).day);
		const timer = setInterval(refreshDate, 30000);
		document.addEventListener('visibilitychange', refreshDate);
		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', refreshDate);
		};
	}, []);
	useEffect(() => {
		const abort = new AbortController();
		fetch('/api/opening-hours', { cache: 'no-store', signal: abort.signal })
			.then(r => (r.ok ? r.json() : null))
			.then(data => {
				if (!abort.signal.aborted) setCalendar(data?.calendar ?? undefined);
			})
			.catch(() => {
				if (!abort.signal.aborted) setCalendar(undefined);
			});
		return () => abort.abort();
	}, [day]);
	const { days, live } = openingWeek(day, calendar);
	return (
		<section id="horaires" className="space-y-4 scroll-mt-24">
			<h2 className="text-xl font-bold">Horaires de la semaine</h2>
			<div className="text-accent font-bold">
				<OpeningStatus initial={initial} calendar={live} />
			</div>
			<dl className="divide-y divide-white/15 text-sm">
				{days.map((d, i) => {
					const usual = periodLabel(regularHours(d.index));
					const label = live ? periodLabel(live[d.date]) : usual;
					return (
						<div
							key={d.date}
							className={
								'flex gap-2 justify-between py-2.5 ' +
								(i === 0 ? 'font-bold' : '')
							}>
							<dt className="first-letter:uppercase">
								{d.label}{' '}
								<time className="whitespace-nowrap" dateTime={d.date}>
									{dateLabel.format(new Date(d.date + 'T12:00Z'))}
								</time>
							</dt>
							<dd className="text-right tabular-nums">
								{label}
								{label !== usual && (
									<span className="block text-xs text-accent">
										Horaire exceptionnel
									</span>
								)}
							</dd>
						</div>
					);
				})}
			</dl>
			<p className="text-sm leading-6 text-neutral-300">
				{live
					? 'Source : '
					: 'Horaires habituels. Pour les jours fériés, vérifiez sur '}
				<a
					href={MAP_LINK}
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex items-center gap-1 underline text-white">
					Google Maps <ExternalLink size={14} aria-hidden />
				</a>
			</p>
		</section>
	);
}

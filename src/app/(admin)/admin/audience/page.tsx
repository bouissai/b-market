import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { loginLink } from '@/lib/login-target';
import { calendarDay, parisClock } from '@/lib/opening-hours';
import { sections, origins, devices } from '@/lib/audience';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';

const number = (value: number) => value.toLocaleString('fr-FR');
const short = (day: string) => day.slice(8) + '/' + day.slice(5, 7);

export default async function AudiencePage({
	searchParams,
}: {
	searchParams: Promise<{ jours?: string }>;
}) {
	const session = await auth();
	if (!session?.user?.isAdmin)
		redirect(session?.user ? '/' : loginLink('/admin/audience'));
	const choice = Number((await searchParams).jours),
		days = [7, 30, 90].includes(choice) ? choice : 7;
	const { day, time } = parisClock(new Date());
	const start = calendarDay(day, 1 - days).date;
	const rows = await prisma.audienceCount.findMany({
		where: { day: { gte: start, lte: day } },
	});
	const totals = new Map<string, number>(),
		values = new Map<string, number>();
	for (const r of rows) {
		totals.set(r.metric, (totals.get(r.metric) ?? 0) + r.count);
		values.set(r.day + r.metric, r.count);
	}
	const series = Array.from({ length: days }, (_, i) => {
		const date = calendarDay(start, i).date;
		return {
			date,
			people: values.get(date + 'people') ?? 0,
			visits: values.get(date + 'visits') ?? 0,
			views: values.get(date + 'views') ?? 0,
		};
	});
	const peak = Math.max(1, ...series.map(v => v.visits));
	const views = totals.get('views') ?? 0,
		visits = totals.get('visits') ?? 0;
	function ranking(
		title: string,
		prefix: string,
		labels: Record<string, string>,
		denom: number,
	) {
		const rows = Object.entries(labels)
			.map(([k, label]) => ({
				label,
				count: totals.get(prefix + '.' + k) ?? 0,
			}))
			.filter(r => r.count)
			.sort((a, b) => b.count - a.count);
		return (
			<section className="min-w-0">
				<h2 className="text-lg font-bold mb-4">{title}</h2>
				{!rows.length && (
					<p className="text-stone-600 text-sm">Pas encore de données.</p>
				)}
				<ol className="space-y-4">
					{rows.map(r => (
						<li key={r.label}>
							<div className="flex items-baseline justify-between gap-2 text-sm">
								<span>{r.label}</span>
								<b className="tabular-nums">
									{number(r.count)}{' '}
									<span className="font-normal text-stone-600 ml-1">
										{Math.round((100 * r.count) / denom)} %
									</span>
								</b>
							</div>
							<div
								aria-hidden
								className="mt-1 h-1.5 bg-stone-100 rounded-full">
								<div
									className="h-full bg-amber-700 rounded-full"
									style={{ width: (100 * r.count) / denom + '%' }}
								/>
							</div>
						</li>
					))}
				</ol>
			</section>
		);
	}
	return (
		<div className="p-4 sm:p-8 max-w-6xl mx-auto text-stone-950 w-full">
			<div className="flex flex-wrap gap-3 justify-between items-center">
				<h1 className="text-2xl sm:text-3xl font-extrabold">
					Fréquentation
				</h1>
				<a
					className="text-sm inline-flex items-center gap-2 py-2 font-semibold underline underline-offset-4"
					href={'?jours=' + days}>
					<RefreshCw size={15} />
					Actualiser
				</a>
			</div>
			<p className="text-sm text-stone-600 my-2">
				Du {short(start)} au {short(day)} inclus · {time} à Paris
			</p>
			<nav aria-label="Période" className="flex gap-2 my-5">
				{[7, 30, 90].map(n => (
					<Link
						key={n}
						href={'?jours=' + n}
						aria-current={n === days ? 'page' : undefined}
						className={
							'text-sm font-bold rounded-lg px-3 py-3 ' +
							(n === days
								? 'bg-stone-900 text-white'
								: 'bg-stone-100 hover:bg-stone-200')
						}>
						{n} jours
					</Link>
				))}
			</nav>
			<dl className="grid grid-cols-2 md:grid-cols-4 border-y border-stone-300 py-4 gap-y-4">
				{[
					[
						'Visiteurs estimés ce jour',
						number(values.get(day + 'people') ?? 0),
					],
					['Visites sur ' + days + ' jours', number(visits)],
					['Pages vues', number(views)],
					[
						'Pages par visite',
						visits ? (views / visits).toFixed(1).replace('.', ',') : '—',
					],
				].map(([label, count]) => (
					<div key={label} className="flex flex-col-reverse justify-end">
						<dt className="text-sm text-stone-700 pr-2">{label}</dt>
						<dd className="tabular-nums font-extrabold text-3xl">
							{count}
						</dd>
					</div>
				))}
			</dl>
			<section className="py-6 border-b border-stone-300">
				<h2 className="font-bold text-lg mb-4">Visites par jour</h2>
				{visits ? (
					<>
						<div
							className="flex gap-px sm:gap-1 h-36 items-end"
							aria-hidden>
							{series.map(s => (
								<div
									key={s.date}
									title={short(s.date) + ' · ' + s.visits + ' visites'}
									className="flex-1 text-center min-w-0">
									<span
										className={
											'text-xs tabular-nums ' +
											(days > 7 ? 'hidden' : '')
										}>
										{number(s.visits)}
									</span>
									<div
										className={
											'mx-auto max-w-16 rounded-t-sm ' +
											(s.date === day
												? 'bg-amber-700'
												: 'bg-stone-800')
										}
										style={{
											height:
												Math.max(1, (111 * s.visits) / peak) + 'px',
										}}
									/>
								</div>
							))}
						</div>
						<div className="flex justify-between text-xs mt-1 text-stone-600">
							<span>{short(start)}</span>
							<span>Maximum de {number(peak)} par jour</span>
							<span>{short(day)}</span>
						</div>
					</>
				) : (
					<p className="text-stone-600">
						Les visites apparaîtront ici dès les premières consultations
						du site public.
					</p>
				)}
				<details className="mt-5 text-sm">
					<summary className="cursor-pointer font-semibold">
						Détail jour par jour
					</summary>
					<table className="mt-3 w-full text-right tabular-nums">
						<thead>
							<tr>
								{['Jour', 'Visiteurs¹', 'Visites', 'Vues'].map(v => (
									<th key={v} className="py-2 first:text-left">
										{v}
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							{series.reverse().map(s => (
								<tr key={s.date} className="border-t border-stone-200">
									<th className="py-2 text-left">{short(s.date)}</th>
									<td>{s.people}</td>
									<td>{s.visits}</td>
									<td>{s.views}</td>
								</tr>
							))}
						</tbody>
					</table>
				</details>
			</section>
			<div className="grid md:grid-cols-2 gap-9 py-7">
				{ranking('Pages vues par rubrique', 'page', sections, views)}
				<div className="space-y-9">
					{ranking('Provenance des visites', 'source', origins, visits)}
					{ranking('Appareils', 'device', devices, visits)}
				</div>
			</div>
			<p className="text-sm leading-relaxed text-stone-600 border-t pt-4">
				¹ Un visiteur correspond à une adresse réseau distincte dans la
				journée. Plusieurs personnes peuvent partager un accès. Un
				changement de réseau ou un redémarrage peut augmenter le décompte.
				Une nouvelle visite commence après 30 minutes sans activité ou à
				minuit. Les données commencent à la mise en service du compteur. Les
				refus de suivi, les pages de compte et l’administration sont exclus.
			</p>
		</div>
	);
}

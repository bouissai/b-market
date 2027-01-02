'use client';
import { useEffect, useRef, useState } from 'react';
import { useBoard } from './use-board';
import Link from 'next/link';
import { ChevronDown, Drumstick, MapPin, Phone } from 'lucide-react';
import { loginLink } from '@/lib/login-target';
import { CGV_VERSION } from '@/lib/legal';
import { money, pickupTimes, roastQty } from '@/lib/rotisserie';
import { timeLabel } from '@/lib/opening-hours';
import { BUSINESS_INFO, MAP_LINK, PHONE_LINK } from '@/lib/site-seo';
import { ROAST_PRICE_CENTS, PRICE_DATE } from '@/lib/shop-prices';

export function RoastShop() {
	const { data, offline, save, refresh, notice, error, clear, saving } =
		useBoard(false);
	const [qty, setQty] = useState(1),
		[time, setTime] = useState(''),
		[terms, setTerms] = useState(false),
		[cancel, setCancel] = useState('');
	const requestId = useRef('');
	const s = data?.service;
	const max = s && data ? Math.min(data.limit, s.left) : 0;
	const slots = s && data ? pickupTimes(s.firstPickup, data.now) : [];
	const byPhone =
		!offline &&
		data &&
		s &&
		s.left > 0 &&
		data.now < '19:00' &&
		(!s.open || (data.connected && !data.allowed));
	const first = s?.firstPickup,
		price = s?.priceCents,
		day = data?.day;
	useEffect(() => {
		setTime('');
		setTerms(false);
		setQty(1);
		requestId.current = '';
	}, [first, price, day]);
	const control =
		'block w-full h-12 min-w-0 appearance-none bg-stone-900 text-white border border-stone-500 rounded-md pl-3 pr-9 mt-1.5 text-base';
	const action =
		'flex w-full min-h-12 items-center justify-center gap-2 rounded-md bg-accent px-3 py-3 text-center font-extrabold text-accent-foreground hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-65';
	return (
		<section className="shop-width pt-5 pb-12 md:py-16">
			<div className="mx-auto grid max-w-lg items-start gap-y-4 md:max-w-4xl md:grid-cols-[1fr_1.15fr] md:grid-rows-[auto_1fr] md:gap-x-12">
				<div className="flex flex-wrap items-center justify-between gap-2 md:block">
					<h1 className="shop-heading flex items-center gap-2">
						<Drumstick size={24} className="text-accent" aria-hidden />
						Poulet rôti<span className="sr-only"> à Fontaine</span>
					</h1>
					<p className="text-right md:mt-3 md:text-left">
						<strong className="block text-xl leading-tight text-accent md:inline md:text-2xl">
							{money(price ?? ROAST_PRICE_CENTS)}
						</strong>{' '}
						<span className="text-sm text-stone-300">TTC la pièce</span>
					</p>
				</div>
				<div className="min-w-0 border-t-2 border-accent pt-4 md:col-start-2 md:row-span-2 md:row-start-1">
					{offline ? (
						<p role="alert">
							Stock indisponible.{' '}
							<button className="underline" onClick={refresh}>
								Réessayer
							</button>
						</p>
					) : !data ? (
						<p role="status">Vérification du stock…</p>
					) : (
						<>
							{notice && (
								<p
									role="status"
									className="mb-4 py-3 px-4 font-bold border-l-2 border-emerald-500 bg-emerald-950">
									{notice}
								</p>
							)}
							{error && (
								<p
									role="alert"
									className="bg-red-950 text-red-100 p-3 mb-4">
									{error}
								</p>
							)}
							<div>
								<div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
									<h2 className="font-bold text-lg">
										{!s
											? 'Pas de fournée annoncée aujourd’hui'
											: data.now >= '19:00'
												? 'Service terminé pour aujourd’hui'
												: !s.left
													? 'Fournée épuisée'
													: s.left === 1
														? 'Dernier poulet'
														: s.left + ' disponibles'}
									</h2>
									{s && s.left > 0 && slots.length > 0 && (
										<p className="text-sm text-stone-300">
											Retrait dès {timeLabel(slots[0])}
										</p>
									)}
								</div>
								{!s || data.now >= '19:00' ? (
									<p className="mt-2 text-sm text-stone-300">
										Les disponibilités sont annoncées le jour même.
									</p>
								) : !s.left ? (
									<p className="mt-2 text-sm text-stone-300">
										Une annulation peut libérer une place.
									</p>
								) : byPhone ? (
									<div className="mt-4 space-y-3">
										<a className={action} href={PHONE_LINK}>
											<Phone size={18} aria-hidden />
											Appeler pour réserver
										</a>
										<p className="text-sm text-stone-300">
											{s.open
												? 'Pour réserver en ligne, faites activer votre compte au comptoir.'
												: 'Vous pouvez aussi réserver au comptoir.'}
										</p>
									</div>
								) : !slots.length ? (
									<p className="mt-2 text-sm text-stone-300">
										Plus de créneau en ligne aujourd’hui.
									</p>
								) : !data.connected ? (
									<div className="mt-4 space-y-3">
										<Link
											className={action}
											href={loginLink('/rotisserie')}>
											Me connecter pour réserver
										</Link>
										<p className="text-sm text-stone-300">
											Réservation en ligne après activation du compte
											au comptoir.
										</p>
									</div>
								) : !max ? (
									<p className="mt-3">
										Vous avez atteint la limite de{' '}
										{roastQty(s.perCustomer)} pour aujourd’hui.
									</p>
								) : (
									<form
										className="mt-4"
										onSubmit={async e => {
											e.preventDefault();
											if (!requestId.current)
												requestId.current = crypto.randomUUID();
											if (
												await save(
													{
														action: 'web',
														id: requestId.current,
														day: data.day,
														qty,
														pickup: time,
														priceCents: s.priceCents,
														terms: CGV_VERSION,
													},
													'Réservation confirmée pour ' +
														time +
														'.',
												)
											) {
												requestId.current = '';
												setTime('');
												setTerms(false);
												setQty(1);
											}
										}}>
										<div className="grid gap-3 grid-cols-2">
											<label className="relative flex min-w-0 flex-col justify-end text-sm font-bold">
												Quantité
												<select
													className={control}
													value={qty <= max ? qty : ''}
													onChange={e => {
														clear();
														setQty(+e.target.value);
													}}
													required>
													<option disabled value="">
														Quantité
													</option>
													{Array.from({ length: max }, (_, i) => (
														<option key={i} value={i + 1}>
															{i + 1}
														</option>
													))}
												</select>
												<ChevronDown
													className="pointer-events-none absolute bottom-4 right-3"
													size={16}
													aria-hidden
												/>
											</label>
											<label className="relative flex min-w-0 flex-col justify-end text-sm font-bold">
												Retrait aujourd’hui
												<select
													className={control}
													value={slots.includes(time) ? time : ''}
													required
													onChange={e => {
														clear();
														setTime(e.target.value);
													}}>
													<option value="" disabled>
														Heure
													</option>
													{slots.map(t => (
														<option key={t}>{t}</option>
													))}
												</select>
												<ChevronDown
													className="pointer-events-none absolute bottom-4 right-3"
													size={16}
													aria-hidden
												/>
											</label>
										</div>
										<label className="my-1 flex min-h-12 items-center gap-3 text-sm">
											<input
												type="checkbox"
												className="size-5 shrink-0 accent-accent"
												required
												checked={terms}
												onChange={e => setTerms(e.target.checked)}
											/>
											<span>
												J’ai lu les{' '}
												<Link
													href="/cgv"
													target="_blank"
													className="underline underline-offset-2">
													conditions de réservation
												</Link>
												.
											</span>
										</label>
										<button
											disabled={
												saving ||
												qty > max ||
												!terms ||
												!slots.includes(time)
											}
											className={action}>
											{saving
												? 'Enregistrement…'
												: 'Réserver · ' +
													money(qty * s.priceCents) +
													' estimés'}
										</button>
									</form>
								)}
							</div>
							{data.rows.length > 0 && (
								<div className="mt-6 border-t pt-4">
									<h2 className="font-bold text-lg">
										Mes retraits du jour
									</h2>
									{data.rows.map(r => (
										<div
											key={r.id}
											className="py-3 border-b border-white/20 text-sm space-y-2">
											<p>
												<b>
													{r.pickup} · {roastQty(r.qty)}
												</b>{' '}
												· {money(r.qty * r.priceCents)} estimés
											</p>
											<p className="text-accent">
												{r.state === 'PICKED'
													? 'Retiré'
													: r.state === 'CANCELLED'
														? 'Annulé'
														: s?.ready
															? 'Prêt à retirer à l’heure prévue'
															: 'Réservé · Cuisson en cours'}
											</p>
											{r.state === 'BOOKED' &&
												(cancel === r.id ? (
													<div className="space-y-2">
														<p>Libérer cette réservation ?</p>
														<div className="flex items-center gap-4">
															<button
																className="underline"
																onClick={() => setCancel('')}>
																Retour
															</button>
															<button
																className="p-3 text-red-200 border border-red-300 rounded-lg"
																disabled={saving}
																onClick={async () => {
																	if (
																		await save(
																			{
																				day: data.day,
																				id: r.id,
																				action: 'cancel',
																			},
																			'Réservation annulée.',
																		)
																	)
																		setCancel('');
																}}>
																Confirmer l’annulation
															</button>
														</div>
													</div>
												) : (
													<button
														className="py-2 underline"
														disabled={saving}
														onClick={() => {
															clear();
															setCancel(r.id);
														}}>
														Annuler cette réservation
													</button>
												))}
										</div>
									))}
								</div>
							)}
						</>
					)}
				</div>
				<div className="min-w-0 text-sm text-stone-300 md:col-start-1">
					<p>
						Réservation hors panier, sans obligation d’achat. Tarif du
						jour au retrait.
					</p>
					<a
						className="mt-2 flex min-h-11 items-center gap-2 hover:underline"
						href={MAP_LINK}
						rel="noreferrer"
						target="_blank">
						<MapPin size={17} aria-hidden className="shrink-0" />
						{BUSINESS_INFO.address}
					</a>
					{!byPhone && (
						<a
							className="inline-flex min-h-11 items-center gap-2 font-bold text-accent underline underline-offset-4"
							href={PHONE_LINK}>
							<Phone size={17} aria-hidden />
							{BUSINESS_INFO.phone}
						</a>
					)}
					<details className="group mt-2 border-t">
						<summary className="flex min-h-12 cursor-pointer items-center justify-between gap-2 font-semibold text-foreground [&::-webkit-details-marker]:hidden">
							Fournées et origine
							<ChevronDown
								size={17}
								aria-hidden
								className="group-open:rotate-180"
							/>
						</summary>
						<p>Le jeudi et le dimanche, parfois d’autres jours.</p>
						<p className="mt-2">Volaille de la région, origine France.</p>
						<p>
							{(price ?? ROAST_PRICE_CENTS) === ROAST_PRICE_CENTS
								? 'Tarif du ' + PRICE_DATE
								: 'Tarif de la fournée du jour'}
						</p>
					</details>
				</div>
			</div>
		</section>
	);
}

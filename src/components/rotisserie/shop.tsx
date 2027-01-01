'use client';
import { useEffect, useRef, useState } from 'react';
import { useBoard } from './use-board';
import Link from 'next/link';
import { Drumstick, Phone } from 'lucide-react';
import { loginLink } from '@/lib/login-target';
import { CGV_VERSION } from '@/lib/legal';
import { money, pickupTimes, roastQty } from '@/lib/rotisserie';
import { BUSINESS_INFO, PHONE_LINK } from '@/lib/site-seo';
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
	const canOrder = !!(s?.open && max > 0 && slots.length);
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
		'block w-full min-w-0 bg-stone-900 text-white border border-stone-500 rounded-md p-3 mt-2 text-base';
	const action =
		'w-full block font-bold text-center p-3.5 text-stone-950 rounded-md bg-accent disabled:opacity-50';
	return (
		<section className="shop-width py-8 md:py-16">
			<div className="max-w-4xl mx-auto grid md:grid-cols-[1fr_1.15fr] gap-6 md:gap-16 items-start">
				<div>
					<p className="text-accent font-bold uppercase text-xs tracking-widest flex items-center gap-2">
						<Drumstick size={18} />
						Rôtisserie du jour
					</p>
					<h1 className="shop-heading mt-3">Poulet rôti à Fontaine</h1>
					<p className="mt-4 font-bold text-xl">
						{money(price ?? ROAST_PRICE_CENTS)} TTC la pièce
					</p>
					<p className="mt-1 text-stone-300">
						Volaille de la région · Origine France
						{(price ?? ROAST_PRICE_CENTS) === ROAST_PRICE_CENTS
							? ' · Tarif du ' + PRICE_DATE
							: ' · Tarif de la fournée du jour'}
					</p>
					<p className="mt-4 text-stone-300 leading-relaxed">
						Le jeudi et le dimanche, parfois d’autres jours. Les poulets
						du jour se réservent par téléphone ou au comptoir. La boutique
						peut aussi ouvrir les réservations en ligne pour les comptes
						autorisés au comptoir. La rôtisserie se réserve séparément du
						panier.
					</p>
					<a
						className="text-accent underline underline-offset-4 font-bold inline-flex items-center gap-2 pt-4"
						href={PHONE_LINK}>
						<Phone size={17} />
						{BUSINESS_INFO.phone}
					</a>
				</div>
				<div className="min-w-0">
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
							{data.rows.length > 0 && (
								<div className="pb-5">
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
							{error && (
								<p
									role="alert"
									className="bg-red-950 text-red-100 p-3 mb-4">
									{error}
								</p>
							)}
							<div className="border-t-2 border-accent py-5">
								<h2 className="font-bold text-xl">
									{!s
										? 'Pas de fournée annoncée aujourd’hui'
										: data.now >= '19:00'
											? 'Service terminé pour aujourd’hui'
											: !s.left
												? 'Tous les poulets sont réservés ou vendus'
												: s.left === 1
													? 'Dernier poulet disponible'
													: s.left + ' poulets disponibles'}
								</h2>
								{s && s.left > 0 && slots.length > 0 && (
									<p className="mt-2 text-stone-300">
										Retrait dès {slots[0]}
									</p>
								)}
								{!s || data.now >= '19:00' ? (
									<p className="mt-3 text-stone-300">
										La boutique met à jour les disponibilités le jour
										même.
									</p>
								) : !s.left ? (
									<p className="mt-3">
										Une annulation peut libérer une place.
									</p>
								) : !s.open ? (
									<div className="mt-4">
										<p className="mb-4 text-stone-300">
											Pour mettre un poulet de côté, appelez la
											boucherie ou passez au comptoir.
										</p>
										<a className={action} href={PHONE_LINK}>
											Appeler pour réserver
										</a>
									</div>
								) : !data.connected ? (
									<div className="mt-5 space-y-3">
										<p>
											Pour réserver en ligne, faites activer votre
											compte au comptoir.
										</p>
										<Link
											className={action}
											href={loginLink('/rotisserie')}>
											Me connecter à mon compte
										</Link>
									</div>
								) : !data.allowed ? (
									<p className="mt-3">
										Demandez au comptoir d’autoriser votre compte pour
										réserver en ligne.
									</p>
								) : !max ? (
									<p className="mt-3">
										Vous avez atteint la limite de{' '}
										{roastQty(s.perCustomer)} pour aujourd’hui.
									</p>
								) : (
									canOrder && (
										<form
											className="space-y-4 mt-5"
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
												<label className="min-w-0 text-sm font-bold">
													Poulets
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
														{Array.from(
															{ length: max },
															(_, i) => (
																<option key={i} value={i + 1}>
																	{i + 1}
																</option>
															),
														)}
													</select>
												</label>
												<label className="min-w-0 text-sm font-bold">
													Retrait aujourd’hui
													<select
														className={control}
														value={
															slots.includes(time) ? time : ''
														}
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
												</label>
											</div>
											<p className="text-sm text-stone-300">
												Retrait au {BUSINESS_INFO.address}. Vous
												décidez de l’achat en boutique au tarif du
												jour. Cette réservation est indépendante du
												panier.
											</p>
											<label className="flex gap-3 items-start">
												<input
													type="checkbox"
													className="mt-1 size-5 shrink-0"
													required
													checked={terms}
													onChange={e =>
														setTerms(e.target.checked)
													}
												/>
												<span>
													J’ai lu les{' '}
													<Link
														href="/cgv"
														target="_blank"
														className="underline">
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
									)
								)}
							</div>
						</>
					)}
				</div>
			</div>
		</section>
	);
}

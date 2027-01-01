'use client';

import { checkoutSummary, type Promo } from '@/lib/checkout';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, Phone } from 'lucide-react';
import { Loading } from '@/components/loading';
import { Button } from '@/components/ui/button';
import { Promotion } from './promotion';
import { loginLink } from '@/lib/login-target';
import { useCartStore, lineItems } from '@/store/useCartStore';
import { CartLines } from './cart-lines';
import { EstimateNotice } from '@/components/site/estimate-notice';
import { Pickup } from './pickup';
import { Review } from './review';
import { CGV_VERSION } from '@/lib/legal';
import { BUSINESS_INFO, PHONE_LINK } from '@/lib/site-seo';
import { isWholeBird, minimumQuantity } from '@/lib/quantities';
import {
	birdInstructions,
	formatPrice,
	type Reservation,
} from '@/lib/reservation';

const steps = ['Panier', 'Retrait', 'Envoi'];
const actionClass =
	'shop-button w-full !min-h-12 !py-2 whitespace-normal disabled:opacity-60 disabled:cursor-not-allowed';

function ReservationAccess() {
	const { status, update } = useSession();
	const [notice, setNotice] = useState('');

	async function refreshAccess() {
		setNotice('');
		const refreshed = await update().catch(() => null);
		if (!refreshed)
			setNotice('Vérification indisponible. Rechargez la page.');
		else if (!refreshed.user.canReserve)
			setNotice('La réservation en ligne reste à activer pour ce compte.');
	}

	return (
		<section className="space-y-3 my-5 border-l-2 border-accent pl-4">
			<h2 className="text-lg font-bold">Réservation en ligne à activer</h2>
			<p className="text-sm leading-relaxed text-foreground/80">
				Vous pouvez déjà estimer vos achats. Pour demander l’accès à la
				réservation, indiquez l’adresse e-mail de votre compte au comptoir.
			</p>
			<div className="flex flex-wrap gap-3">
				<Button asChild variant="accent" className="min-h-11">
					<a href={PHONE_LINK}>
						<Phone aria-hidden="true" />
						{BUSINESS_INFO.phone}
					</a>
				</Button>
				<Button
					className="min-h-11"
					variant="outline"
					type="button"
					onClick={refreshAccess}
					disabled={status === 'loading'}>
					{status === 'loading' ? 'Vérification…' : 'Vérifier mon accès'}
				</Button>
			</div>
			{notice && (
				<p role="status" className="text-sm">
					{notice}
				</p>
			)}
			<Link
				className="inline-block text-sm underline underline-offset-4"
				href="/contact#horaires">
				Horaires et accès à la boutique
			</Link>
		</section>
	);
}

export default function Checkout() {
	const { data: session } = useSession();
	return <CheckoutForm key={session?.user.id} />;
}

function CheckoutForm() {
	const { data: session, status, update } = useSession();
	const canReserve = session?.user.canReserve === true;
	const router = useRouter();
	const {
		owner,
		cartItems,
		isLoading,
		loadingItems,
		fetchCartItems,
		error,
		showMergePopup,
	} = useCartStore();
	const [customerNote, setCustomerNote] = useState('');
	const [counts, setCounts] = useState<Record<string, number>>({});
	const whole = cartItems
		.filter(i => isWholeBird(i.article.name, i.article.unit))
		.map(({ article, quantity }) => ({
			articleId: article.id!,
			nameAtOrder: article.name!,
			unit: article.unit!,
			quantity,
			max: Math.floor(
				quantity / minimumQuantity(article.unit, article.name),
			),
		}));
	const birds = whole.map(({ articleId, max }) => ({
		articleId,
		count: counts[articleId] <= max ? counts[articleId] : 1,
	}));
	const instructions = birdInstructions(whole, birds);
	const [termsRead, setTermsRead] = useState(false);
	const [step, setStep] = useState(0);
	const [checkedVersion, setCheckedVersion] = useState('');
	const [submitting, setSubmitting] = useState(false);
	const [checking, setChecking] = useState(false);
	const [message, setMessage] = useState('');
	const [changed, setChanged] = useState(false);
	const [validatedPromo, setPromo] = useState<Promo | null>(null);
	const promo = canReserve ? validatedPromo : null;

	useEffect(() => {
		if (status === 'unauthenticated') {
			router.replace(loginLink('/checkout'));
		}
	}, [status, router]);

	const { subtotal, reduction, total, review, version } = checkoutSummary(
		cartItems,
		promo,
	);
	if (step > 0 && !submitting && (version !== checkedVersion || !canReserve)) {
		setStep(0);
		setTermsRead(false);
		setChanged(true);
	}
	const blocked =
		review ||
		submitting ||
		checking ||
		Boolean(loadingItems.size) ||
		showMergePopup;
	const active = canReserve ? step : 0;

	function goTo(next: number) {
		if (blocked || !canReserve || next > active + 1) return;
		setChanged(false);
		setCheckedVersion(version);
		setStep(next);
		setTermsRead(false);
		setMessage('');
		document
			.getElementById('reservation-title')
			?.focus({ preventScroll: true });
		window.scrollTo({ top: 0 });
	}

	async function reserve(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (active !== 2 || !termsRead || blocked || !cartItems.length) return;
		setSubmitting(true);
		setMessage('');
		const body: Reservation = {
			orderItems: lineItems(cartItems),
			total,
			promoCode: promo?.code ?? null,
			termsVersion: CGV_VERSION,
			termsRead: true,
			customerNote: customerNote.trim(),
			birds,
		};
		try {
			const response = await fetch('/api/orders', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body),
			});
			const data = await response.json();
			if (response.ok) {
				router.replace('/confirmation?id=' + data.id);
				await fetchCartItems();
				return;
			}
			setMessage(data.message || 'Demande non enregistrée.');
			if (response.status === 401) {
				router.replace(loginLink('/checkout'));
				return;
			}
			if (response.status === 403 || response.status === 409) {
				setStep(0);
				setTermsRead(false);
				setPromo(null);
				if (response.status === 403) await update().catch(() => null);
				else await fetchCartItems();
			}
		} catch {
			setMessage(
				'La boutique n’a pas pu accuser réception. Vérifiez votre historique avant de renvoyer la demande.',
			);
		}
		setSubmitting(false);
		window.scrollTo({ top: 0 });
	}

	if (!session || isLoading || owner !== session.user.id) return <Loading />;
	const { user } = session;
	return (
		<div className="mx-auto max-w-5xl px-4 sm:px-6 pt-4 sm:pt-8 pb-8 min-h-[72svh]">
			{active ? (
				<button
					type="button"
					className="shop-link min-h-9"
					disabled={submitting}
					onClick={() => goTo(active - 1)}>
					<ArrowLeft size={16} /> Retour{' '}
					{active === 1 ? 'au panier' : 'au retrait'}
				</button>
			) : (
				<Link href="/products" className="shop-link min-h-9">
					<ArrowLeft size={16} /> Continuer ma sélection
				</Link>
			)}
			<div className="mt-1 mb-3 md:mb-5 flex flex-wrap items-center justify-between gap-1 md:gap-3">
				<h1
					id="reservation-title"
					tabIndex={-1}
					className="shop-heading focus:outline-none [@media(max-height:680px)_and_(max-width:767px)]:sr-only">
					{canReserve ? 'Ma réservation' : 'Mon panier'}
				</h1>
				{canReserve && !!cartItems.length && !error && (
					<ol
						className="flex gap-2 sm:gap-4 justify-between items-center max-sm:w-full"
						aria-label="Étapes de la réservation">
						{steps.map((label, index) => (
							<li
								key={label}
								aria-current={index === active ? 'step' : undefined}>
								<button
									type="button"
									disabled={index >= active || submitting}
									aria-label={
										index === active
											? 'Étape ' + (index + 1) + ' sur 3 · ' + label
											: label
									}
									className={
										'min-h-10 inline-flex items-center gap-1.5 sm:gap-2 text-sm font-bold ' +
										(index === active
											? 'text-accent'
											: index < active
												? 'text-foreground hover:underline underline-offset-4'
												: 'text-muted-foreground')
									}
									onClick={() => goTo(index)}>
									<span
										className={
											'size-6 grid place-items-center rounded-full text-xs ' +
											(active === index
												? 'bg-accent text-accent-foreground'
												: 'border border-current/50')
										}
										aria-hidden>
										{index < active ? <Check size={14} /> : index + 1}
									</span>
									{label}
								</button>
							</li>
						))}
					</ol>
				)}
			</div>
			{message && (
				<p
					role="alert"
					className="mb-5 rounded-md border border-rose-400/50 text-rose-100 bg-rose-500/10 p-4">
					{message}{' '}
					<Link href="/order-history" className="underline">
						Voir mon historique
					</Link>
				</p>
			)}
			{error ? (
				<div className="space-y-4">
					<p role="alert">{error}</p>
					<Button onClick={() => fetchCartItems()}>Réessayer</Button>
				</div>
			) : !cartItems.length ? (
				<p role="status">
					{submitting ? 'Demande enregistrée.' : 'Votre panier est vide.'}
				</p>
			) : (
				<>
					<p role="status" className="sr-only">
						{canReserve &&
							'Étape ' + (active + 1) + ' sur 3 · ' + steps[active]}
					</p>
					{!canReserve && <ReservationAccess />}
					{changed && (
						<p role="alert" className="text-accent mb-4">
							Votre panier a changé. Vérifiez la sélection avant de
							continuer.
						</p>
					)}
					<div className="grid gap-5 md:gap-8 lg:gap-14 md:grid-cols-[minmax(0,1fr)_minmax(18rem,36%)]">
						<section className="min-w-0">
							{active === 0 && (
								<>
									<h2 className="text-xl font-bold">
										Votre sélection
									</h2>
									<CartLines disabled={submitting} />
									{canReserve && !review && (
										<Promotion
											promo={promo}
											setPromo={setPromo}
											checking={checking}
											setChecking={setChecking}
										/>
									)}
								</>
							)}
							{active === 1 && (
								<Pickup
									birds={whole.map((line, i) => ({
										...line,
										count: birds[i].count,
									}))}
									onCount={(id, n) =>
										setCounts(values => ({ ...values, [id]: n }))
									}
									user={user}
									note={customerNote}
									onChange={setCustomerNote}
								/>
							)}
							{active === 2 && (
								<Review
									items={cartItems}
									email={user.email}
									note={[instructions, customerNote.trim()]
										.filter(Boolean)
										.join('\n')}
								/>
							)}
						</section>
						<section
							className={`min-w-0 self-end md:self-start ${active === 0 ? 'sticky' : 'md:sticky'} bottom-0 md:bottom-auto md:top-28 z-10 bg-background border-t pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2 md:space-y-3 max-md:shadow-[0_-8px_12px_hsl(var(--background)/0.82)] md:border md:bg-card md:rounded-xl md:p-5 lg:p-6 [@media(max-height:460px)]:static`}>
							{review ? (
								<p role="status" className="text-sm text-accent">
									Choisissez une nouvelle quantité pour les articles
									signalés afin de recalculer le total.
								</p>
							) : (
								<>
									<div
										className="space-y-1 tabular-nums"
										aria-live="polite">
										{promo && (
											<>
												<p className="hidden md:flex justify-between text-sm">
													<span>Sous-total</span>
													<span>{formatPrice(subtotal)}</span>
												</p>
												<p className="flex justify-between text-xs md:text-sm text-accent">
													<span>Remise</span>
													<span>− {formatPrice(reduction)}</span>
												</p>
											</>
										)}
										<p className="flex items-center justify-between gap-3 font-semibold">
											<span>Total TTC estimé</span>
											<strong className="text-xl whitespace-nowrap">
												{formatPrice(total)}
											</strong>
										</p>
									</div>
									<p className="text-xs md:text-sm text-muted-foreground leading-relaxed">
										<EstimateNotice items={cartItems} />
										{!canReserve &&
											' Vous pouvez refuser l’achat sans frais.'}
									</p>
									{canReserve &&
										(active === 2 ? (
											<form
												onSubmit={reserve}
												className="space-y-2 md:space-y-3">
												<div className="flex items-start gap-3">
													<input
														id="conditions"
														type="checkbox"
														className="mt-0.5 h-5 w-5 shrink-0 accent-accent"
														required
														checked={termsRead}
														disabled={submitting}
														onChange={event =>
															setTermsRead(event.target.checked)
														}
													/>
													<label
														htmlFor="conditions"
														className="text-sm leading-snug">
														J’ai lu les{' '}
														<Link
															href="/cgv"
															target="_blank"
															rel="noopener"
															className="underline underline-offset-4">
															conditions de réservation et de
															vente
														</Link>
														.
													</label>
												</div>
												<button
													type="submit"
													className={actionClass}
													disabled={blocked || !termsRead}>
													{submitting
														? 'Envoi en cours…'
														: 'Envoyer ma demande'}
												</button>
												<p className="text-center text-xs text-muted-foreground">
													Gratuite, sans obligation d’achat.
												</p>
											</form>
										) : (
											<button
												type="button"
												onClick={() => goTo(active + 1)}
												disabled={blocked}
												className={actionClass}>
												{active === 0
													? 'Retrait et découpe'
													: 'Vérifier ma demande'}
												<ArrowRight size={17} aria-hidden />
											</button>
										))}
								</>
							)}
						</section>
					</div>
				</>
			)}
		</div>
	);
}

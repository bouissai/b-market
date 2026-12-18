'use client';

import { unitChanged } from '@/lib/quantities';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, MapPin, X } from 'lucide-react';
import { Loading } from '@/components/loading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { loginLink } from '@/lib/login-target';
import { useCartStore, lineItems } from '@/store/useCartStore';
import { CartLines } from './cart-lines';
import { HOURS_LABEL, OPEN_DAYS } from '@/lib/opening-hours';
import { CGV_VERSION } from '@/lib/legal';
import { BUSINESS_INFO } from '@/lib/site-seo';
import { formatPrice, totals, type Reservation } from '@/lib/reservation';

type Promo = { code: string; discount: number };

export default function Checkout() {
	const { data: session, status } = useSession();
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
	const [termsRead, setTermsRead] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [checking, setChecking] = useState(false);
	const [message, setMessage] = useState('');
	const [promoError, setPromoError] = useState('');
	const [promo, setPromo] = useState<Promo | null>(null);

	useEffect(() => {
		if (status === 'unauthenticated') {
			router.replace(loginLink('/checkout'));
		}
	}, [status, router]);

	const review = cartItems.some(i => unitChanged(i.unitAtAdd, i.article.unit));
	const { subtotal, reduction, total } = totals(
		cartItems
			.filter(i => !unitChanged(i.unitAtAdd, i.article.unit))
			.map(item => ({
				price: item.article.price!,
				quantity: item.quantity,
			})),
		promo?.discount,
	);

	async function validatePromo(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const code = new FormData(event.currentTarget).get('code');
		setChecking(true);
		setPromoError('');
		try {
			const response = await fetch('/api/promo-codes/validate', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ code }),
			});
			const data = await response.json();
			if (response.ok) setPromo(data);
			else setPromoError(data.message || 'Code promo non valable.');
		} catch {
			setPromoError('La vérification du code est indisponible.');
		} finally {
			setChecking(false);
		}
	}

	async function reserve(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (
			review ||
			!termsRead ||
			submitting ||
			checking ||
			loadingItems.size ||
			showMergePopup
		)
			return;
		setSubmitting(true);
		setMessage('');
		const body: Reservation = {
			orderItems: lineItems(cartItems),
			total,
			promoCode: promo?.code ?? null,
			termsVersion: CGV_VERSION,
			termsRead: true,
			customerNote: customerNote.trim(),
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
			if (response.status === 409) {
				setPromo(null);
				await fetchCartItems();
			}
		} catch {
			setMessage(
				'La boutique n’a pas pu accuser réception. Vérifiez votre historique avant de renvoyer la demande.',
			);
		}
		setSubmitting(false);
	}

	if (!session || isLoading || owner !== session.user.id) return <Loading />;
	const { user } = session;
	return (
		<div className="mx-auto max-w-6xl px-5 py-10 lg:py-16">
			<Link
				href="/products"
				className="inline-flex items-center gap-2 text-sm underline-offset-4 hover:underline">
				<ArrowLeft size={16} /> Continuer ma sélection
			</Link>
			<h1 className="mb-9 mt-4 text-3xl font-semibold sm:text-5xl">
				Ma réservation
			</h1>
			{message && (
				<p role="alert" className="mb-6 rounded-md border p-4">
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
				<div className="grid gap-10 lg:grid-cols-[1fr_25rem] lg:gap-16">
					<section className="min-w-0">
						<h2 className="text-xl font-medium">Votre sélection</h2>
						<CartLines disabled={submitting} />
						{review ? (
							<p role="status" className="text-sm text-accent">
								Choisissez une nouvelle quantité pour les articles
								signalés afin de recalculer le total.
							</p>
						) : (
							<div className="space-y-3 border-t pt-5">
								{promo ? (
									<div className="flex items-center justify-between gap-3">
										<span>Code {promo.code}</span>
										<Button
											size="sm"
											variant="outline"
											onClick={() => setPromo(null)}
											disabled={submitting}>
											<X /> Retirer
										</Button>
									</div>
								) : (
									<form onSubmit={validatePromo}>
										<label className="text-sm" htmlFor="promo">
											Code promo
										</label>
										<div className="mt-2 flex gap-2">
											<Input
												className="max-w-60"
												id="promo"
												name="code"
												required
												maxLength={64}
												disabled={checking || submitting}
											/>
											<Button
												type="submit"
												variant="outline"
												disabled={checking || submitting}>
												Appliquer
											</Button>
										</div>
										{promoError && (
											<p className="mt-2 text-sm" role="alert">
												{promoError}
											</p>
										)}
									</form>
								)}
								<div className="space-y-2 pt-3" aria-live="polite">
									{promo && (
										<>
											<p className="flex justify-between">
												<span>Sous-total</span>
												<span>{formatPrice(subtotal)}</span>
											</p>
											<p className="flex justify-between text-accent">
												<span>Remise</span>
												<span>− {formatPrice(reduction)}</span>
											</p>
										</>
									)}
									<p className="flex justify-between gap-3 text-lg font-semibold">
										<span>Total TTC estimé</span>
										<span>{formatPrice(total)}</span>
									</p>
								</div>
							</div>
						)}
					</section>
					<section className="min-w-0 space-y-5 leading-relaxed">
						<div>
							<h2 className="flex items-center gap-2 text-xl font-medium">
								<MapPin size={20} aria-hidden="true" />
								Retrait en boutique
							</h2>
							<p className="mt-2">{BUSINESS_INFO.address}</p>
							<Link
								className="text-sm text-accent underline underline-offset-4"
								href="/contact#horaires">
								{OPEN_DAYS}, {HOURS_LABEL}
							</Link>
							<p className="mt-2 text-sm text-foreground/80">
								La réservation est gratuite, sans obligation d’achat et
								sous réserve de disponibilité. Nous vous écrivons à la
								confirmation. Attendez l’e-mail indiquant que votre
								commande est prête avant de venir.
							</p>
							<p className="mt-2 text-sm text-foreground/80">
								Vérifiez sur place l’origine, les allergènes, le poids
								et le prix définitif avant tout achat et paiement en
								caisse.
							</p>
						</div>
						<div className="space-y-2 border-t pt-4">
							<h2 className="text-lg font-medium">Vos coordonnées</h2>
							<p className="break-words">
								{user.firstname} {user.lastname}
								<br />
								{user.email}
								{user.phone && (
									<>
										<br />
										{user.phone}
									</>
								)}
							</p>
							<Link
								className="text-sm underline underline-offset-4"
								href="/account-infos">
								Modifier mes coordonnées
							</Link>
							<p className="text-sm text-foreground/80">
								B Market utilise les coordonnées de votre compte pour
								traiter votre demande et vous contacter.{' '}
								<Link
									className="underline"
									href="/politique-confidentialite">
									Données personnelles et droits
								</Link>
							</p>
						</div>
						<form className="space-y-5 border-t pt-5" onSubmit={reserve}>
							<div className="space-y-2">
								<label className="font-bold" htmlFor="cut">
									Une demande de découpe ?{' '}
									<span className="font-normal text-sm">
										(facultatif)
									</span>
								</label>
								<textarea
									id="cut"
									className="w-full bg-background rounded-md border p-3"
									disabled={submitting}
									maxLength={400}
									rows={3}
									value={customerNote}
									onChange={e => setCustomerNote(e.target.value)}
									placeholder="Par exemple, séparer les côtelettes en deux paquets."
									aria-describedby="cut-help"
								/>
								<p id="cut-help" className="text-xs text-foreground/80">
									Selon les possibilités de la boutique. Évitez les
									informations de santé.
								</p>
							</div>
							<div className="flex items-start gap-3">
								<input
									type="checkbox"
									className="mt-1 h-5 w-5 shrink-0 accent-accent"
									id="conditions"
									required
									checked={termsRead}
									onChange={event =>
										setTermsRead(event.target.checked)
									}
								/>
								<label htmlFor="conditions">
									J’ai lu les{' '}
									<Link
										href="/cgv"
										className="underline underline-offset-4">
										conditions de réservation et de vente
									</Link>
									.
								</label>
							</div>
							<Button
								type="submit"
								className="min-h-12 w-full whitespace-normal"
								variant="accent"
								disabled={
									review ||
									!termsRead ||
									checking ||
									submitting ||
									Boolean(loadingItems.size) ||
									showMergePopup
								}>
								{submitting
									? 'Envoi en cours…'
									: 'Envoyer ma demande de réservation'}
							</Button>
						</form>
					</section>
				</div>
			)}
		</div>
	);
}

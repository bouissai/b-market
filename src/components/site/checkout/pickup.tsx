import Link from 'next/link';
import type { Session } from 'next-auth';
import { MapPin, PencilLine } from 'lucide-react';
import { HOURS_LABEL, OPEN_DAYS } from '@/lib/opening-hours';
import { displayQuantity } from '@/lib/quantities';
import { BUSINESS_INFO } from '@/lib/site-seo';

export function Pickup({
	user,
	birds,
	onCount,
	note,
	onChange,
}: {
	user: Session['user'];
	birds: {
		articleId: string;
		nameAtOrder: string;
		quantity: number;
		max: number;
		count: number;
	}[];
	onCount: (id: string, count: number) => void;
	note: string;
	onChange: (value: string) => void;
}) {
	return (
		<div className="divide-y">
			<section className="pb-4 space-y-1">
				<h2 className="text-xl font-bold flex items-center gap-2">
					<MapPin className="text-accent" size={20} aria-hidden />
					Retrait en boutique
				</h2>
				<p>{BUSINESS_INFO.address}</p>
				<Link
					className="text-sm text-accent underline underline-offset-4"
					href="/contact#horaires"
					target="_blank"
					rel="noopener">
					{OPEN_DAYS}, {HOURS_LABEL}
				</Link>
				<p className="text-sm text-muted-foreground">
					Attendez l’e-mail « Votre réservation est prête », puis venez
					pendant les heures d’ouverture avec votre numéro de réservation.
					Paiement sur place après pesée.
				</p>
			</section>
			<section className="py-4 space-y-2">
				<div className="flex items-center justify-between flex-wrap gap-2">
					<h2 className="font-bold">Vos coordonnées</h2>
					<Link
						className="text-sm inline-flex items-center gap-1.5 underline underline-offset-4 min-h-8"
						href="/account-infos"
						aria-label="Modifier mes coordonnées">
						<PencilLine size={14} aria-hidden />
						Modifier
					</Link>
				</div>
				<p className="break-words text-sm leading-relaxed">
					{user.firstname} {user.lastname}
					{user.phone && <> · {user.phone}</>}
					<br />
					{user.email}
				</p>
				<p className="text-xs text-muted-foreground leading-relaxed">
					B Market utilise ces coordonnées pour suivre votre demande.{' '}
					<Link
						className="underline"
						href="/politique-confidentialite"
						target="_blank"
						rel="noopener">
						Données personnelles et droits
					</Link>
				</p>
			</section>
			{birds.length > 0 && (
				<fieldset className="py-4 space-y-3">
					<legend className="font-bold pt-4">Volailles entières</legend>
					{birds.map(b => (
						<label
							key={b.articleId}
							className="flex items-center justify-between gap-3">
							<span>
								{b.nameAtOrder} · {displayQuantity(b.quantity, 'kg')} au
								total
								<span className="block text-sm text-muted-foreground">
									Nombre de pièces
								</span>
							</span>
							<select
								className="h-11 bg-background border rounded px-3"
								value={b.count}
								onChange={event =>
									onCount(b.articleId, Number(event.target.value))
								}>
								{Array.from({ length: b.max }, (_, i) => (
									<option key={i} value={i + 1}>
										{i + 1}
									</option>
								))}
							</select>
						</label>
					))}
					<p className="text-sm text-muted-foreground">
						Prévoyez au moins 1 kg par volaille. Pour en demander
						davantage, augmentez le poids total dans le panier.
					</p>
				</fieldset>
			)}
			<div className="pt-4 space-y-2">
				<label className="font-bold" htmlFor="cut">
					Découpe ou emballage{' '}
					<span className="font-normal text-sm text-muted-foreground">
						(facultatif)
					</span>
				</label>
				<textarea
					id="cut"
					className="w-full bg-background rounded-md border p-3"
					maxLength={400}
					rows={2}
					value={note}
					onChange={e => onChange(e.target.value)}
					placeholder="Ex. Séparer les côtelettes en deux paquets."
					aria-describedby="cut-help"
				/>
				<p
					id="cut-help"
					className="text-xs text-muted-foreground leading-relaxed">
					Selon les possibilités de la boutique. Évitez les informations de
					santé.
				</p>
			</div>
		</div>
	);
}

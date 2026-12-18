'use client';

import { useState } from 'react';
import type { Session } from 'next-auth';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { PhoneInput } from '@/components/ui/phone-input';
import { AccountPrivacyNotice } from '@/components/auth/privacy-notice';
import { PasswordForm } from '@/components/auth/password-form';
import { accountRequest } from '@/components/auth/account-request';
import { BUSINESS_INFO } from '@/lib/site-seo';
import { accountPhone, profileSchema } from '@/types/user';

export function PersonnalInformations({ user }: { user: Session['user'] }) {
	const { data, status, update } = useSession();
	const router = useRouter();
	const [signedOut, setSignedOut] = useState('');
	const [phone, setPhone] = useState(accountPhone(user.phone));
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');
	const { canReserve } = user;

	if (
		signedOut ||
		status === 'unauthenticated' ||
		(data && data.user.id !== user.id)
	) {
		return (
			<div className="mx-auto max-w-xl space-y-6 px-5 py-20">
				<h1 className="text-3xl font-semibold">Mon compte</h1>
				<p role="status">
					{signedOut ||
						'Votre session a pris fin. Veuillez vous reconnecter.'}
				</p>
				<Button asChild>
					<Link href="/auth">Se connecter</Link>
				</Button>
			</div>
		);
	}

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		const values = profileSchema.safeParse({
			firstname: data.get('firstname'),
			lastname: data.get('lastname'),
			phone,
		});
		if (!values.success) {
			setMessage(values.error.issues[0].message);
			return;
		}
		setBusy(true);
		setMessage('');
		const result = await accountRequest('/api/users/me', values.data);
		setBusy(false);
		setMessage(result.message);
		if (result.ok) {
			await update();
			router.refresh();
		}
	}

	return (
		<div className="mx-auto max-w-xl space-y-7 px-5 py-20">
			<h1 className="text-3xl font-semibold">
				Mes informations personnelles
			</h1>
			<div className="flex flex-wrap gap-4 text-sm">
				<Link
					className="underline underline-offset-4"
					href="/order-history">
					Mes réservations
				</Link>
				{user.isAdmin && (
					<Link className="underline underline-offset-4" href="/admin">
						Administration
					</Link>
				)}
			</div>
			<section className="space-y-2 border-l-2 border-accent pl-4">
				<h2 className="font-semibold">
					{canReserve
						? 'Réservation en ligne activée'
						: 'Réservation sur autorisation'}
				</h2>
				{canReserve ? (
					<p className="text-sm leading-relaxed">
						Si vous modifiez votre nom, votre prénom ou votre numéro de
						téléphone, la boutique devra réactiver la réservation en
						ligne.
					</p>
				) : (
					<p className="text-sm leading-relaxed">
						Pour demander l’accès à la réservation en ligne, présentez
						l’adresse e-mail de votre compte{' '}
						<Link
							href="/contact#horaires"
							className="underline underline-offset-2">
							au comptoir de la boucherie
						</Link>
						.
					</p>
				)}
			</section>
			<form method="post" onSubmit={submit} className="space-y-5">
				<div className="grid gap-4 sm:grid-cols-2">
					<div className="space-y-2">
						<Label htmlFor="firstname">Prénom</Label>
						<Input
							className="h-11"
							id="firstname"
							name="firstname"
							autoComplete="given-name"
							maxLength={80}
							required
							defaultValue={user.firstname}
						/>
					</div>
					<div className="space-y-2">
						<Label htmlFor="lastname">Nom</Label>
						<Input
							className="h-11"
							id="lastname"
							name="lastname"
							autoComplete="family-name"
							maxLength={80}
							required
							defaultValue={user.lastname}
						/>
					</div>
				</div>
				<div className="space-y-2">
					<Label htmlFor="email">Adresse e-mail vérifiée</Label>
					<Input
						className="h-11"
						id="email"
						type="email"
						value={user.email}
						readOnly
					/>
					<p className="text-sm text-foreground/80">
						Pour la modifier,{' '}
						<Link
							className="underline underline-offset-2"
							href="/contact">
							contactez la boutique
						</Link>
						.
					</p>
				</div>
				<div className="space-y-2">
					<Label htmlFor="phone">Téléphone (facultatif)</Label>
					<PhoneInput
						id="phone"
						value={phone}
						onChange={setPhone}
						autoComplete="tel"
						international={false}
						defaultCountry="FR"
					/>
				</div>
				<AccountPrivacyNotice />
				{message && (
					<p role="status" className="text-sm font-semibold">
						{message}
					</p>
				)}
				<Button className="w-full min-h-11" type="submit" disabled={busy}>
					{busy ? 'Enregistrement…' : 'Enregistrer mes coordonnées'}
				</Button>
			</form>
			<details className="border-t pt-6">
				<summary className="cursor-pointer font-semibold">
					Changer mon mot de passe
				</summary>
				<div className="pt-6">
					<PasswordForm onSaved={setSignedOut} />
				</div>
			</details>
			<section className="border-t pt-6 space-y-3">
				<h2 className="font-semibold">Mes données personnelles</h2>
				<p className="text-sm text-muted-foreground">
					Téléchargez une copie de votre profil, de votre panier et de vos
					réservations. Pour fermer votre compte, écrivez à la boutique
					depuis votre adresse vérifiée.
				</p>
				<div className="flex flex-wrap gap-4 text-sm">
					<a
						className="underline underline-offset-4"
						href="/api/users/me/export"
						download>
						Télécharger mes données (JSON)
					</a>
					<a
						className="underline underline-offset-4"
						href={
							'mailto:' +
							BUSINESS_INFO.email +
							'?subject=' +
							encodeURIComponent('Clôture de mon compte B Market')
						}>
						Demander la clôture du compte
					</a>
				</div>
			</section>
		</div>
	);
}

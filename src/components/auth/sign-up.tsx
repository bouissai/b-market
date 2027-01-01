'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PhoneInput } from '@/components/ui/phone-input';
import { passwordMinimum, signUpSchema } from '@/types/user';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { AccountPrivacyNotice } from './privacy-notice';
import { accountRequest } from './account-request';
import { AccessError, MailRequested } from './feedback';

export default function SignUp({ fromCart = false }: { fromCart?: boolean }) {
	const [phone, setPhone] = useState('');
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');
	const [requested, setRequested] = useState('');
	const address = useRef<HTMLInputElement>(null);

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = event.currentTarget;
		const values = Object.fromEntries(new FormData(form));
		const result = signUpSchema.safeParse({ ...values, phone });
		if (!result.success) {
			setMessage(result.error.issues[0].message);
			return;
		}
		setMessage('');
		setBusy(true);
		const { email, firstname, lastname } = result.data;
		const response = await accountRequest('/api/auth/register', {
			email,
			firstname,
			lastname,
			phone,
		});
		setBusy(false);
		if (response.ok) setRequested(email);
		else setMessage(response.message);
	}

	return (
		<>
			{requested && (
				<MailRequested
					registration
					email={requested}
					fromCart={fromCart}
					onBack={() => {
						setRequested('');
						requestAnimationFrame(() => address.current?.focus());
					}}
				/>
			)}
			<form
				method="post"
				onSubmit={submit}
				hidden={!!requested}
				className="space-y-4 pt-3">
				<ol className="list-decimal space-y-1 pl-5 text-sm leading-relaxed text-foreground/80">
					<li>
						Ouvrez le lien reçu par e-mail pour choisir votre mot de passe
						({passwordMinimum} caractères minimum).
						{fromCart &&
							' Utilisez ce navigateur pour retrouver votre panier.'}
					</li>
					<li>
						Pour réserver en ligne, indiquez cette adresse e-mail au
						comptoir et demandez{' '}
						<Link href="/faq#retrait" className="text-accent underline">
							l’autorisation de la boutique
						</Link>
						.
					</li>
				</ol>
				<div className="grid grid-cols-2 gap-3">
					<div className="space-y-2">
						<Label htmlFor="firstname">Prénom</Label>
						<Input
							className="h-11"
							id="firstname"
							name="firstname"
							autoComplete="given-name"
							maxLength={80}
							required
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
						/>
					</div>
				</div>
				<div className="space-y-2">
					<Label htmlFor="email">Adresse e-mail</Label>
					<Input
						className="h-11"
						id="email"
						ref={address}
						name="email"
						type="email"
						autoComplete="email"
						required
						maxLength={254}
					/>
				</div>
				<div className="space-y-2">
					<Label htmlFor="confirmEmail">Confirmer l’adresse e-mail</Label>
					<Input
						className="h-11"
						id="confirmEmail"
						name="confirmEmail"
						type="email"
						required
						maxLength={254}
					/>
				</div>
				<div className="space-y-2">
					<Label htmlFor="phone">Téléphone (facultatif)</Label>
					<PhoneInput
						id="phone"
						value={phone}
						onChange={setPhone}
						international={false}
						defaultCountry="FR"
						autoComplete="tel"
					/>
				</div>
				<AccountPrivacyNotice />
				{message && <AccessError message={message} />}
				<Button
					className="w-full min-h-11 whitespace-normal"
					variant="accent"
					type="submit"
					disabled={busy}>
					{busy ? 'Envoi en cours…' : 'Recevoir mon lien d’inscription'}
				</Button>
			</form>
		</>
	);
}

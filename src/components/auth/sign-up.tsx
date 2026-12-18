'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PhoneInput } from '@/components/ui/phone-input';
import { signUpSchema } from '@/types/user';
import { useState } from 'react';
import { AccountPrivacyNotice } from './privacy-notice';
import { accountRequest } from './account-request';

export default function SignUp({ fromCart = false }: { fromCart?: boolean }) {
	const [phone, setPhone] = useState('');
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');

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
		setMessage(response.message);
		if (response.ok) {
			form.reset();
			setPhone('');
		}
	}

	return (
		<form method="post" onSubmit={submit} className="space-y-5 pt-4">
			<p className="text-sm leading-relaxed text-foreground/80">
				Vous choisirez votre mot de passe en suivant le lien envoyé par
				e-mail.{' '}
				{fromCart &&
					'Ouvrez ce lien dans ce navigateur pour retrouver votre panier.'}
			</p>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
			{message && (
				<p role="status" className="text-sm font-semibold">
					{message}
				</p>
			)}
			<Button className="w-full min-h-11" type="submit" disabled={busy}>
				{busy ? 'Envoi en cours…' : 'Recevoir mon lien d’inscription'}
			</Button>
		</form>
	);
}

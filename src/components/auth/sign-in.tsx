'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { accountRequest } from './account-request';

export default function SignIn() {
	const [reset, setReset] = useState(false);
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		const email = data.get('email');
		setMessage('');
		setBusy(true);
		try {
			if (reset) {
				const result = await accountRequest('/api/auth/reset-password', {
					email,
				});
				setMessage(result.message);
				return;
			}
			const result = await signIn('credentials', {
				email,
				password: data.get('password'),
				redirect: false,
			});
			if (!result?.ok || result.error) {
				setMessage(
					'Adresse ou mot de passe incorrect, ou compte à activer.',
				);
			}
		} catch {
			setMessage(
				'Connexion impossible pour le moment. Réessayez dans quelques minutes.',
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<form className="space-y-5 pt-4" method="post" onSubmit={submit}>
			<p className="text-sm leading-relaxed text-foreground/80">
				{reset
					? 'Indiquez l’adresse de votre compte pour recevoir un lien et choisir un nouveau mot de passe.'
					: 'Retrouvez votre panier, vos réservations et vos coordonnées.'}
			</p>
			<div className="space-y-2">
				<Label htmlFor="email">Adresse e-mail</Label>
				<Input
					className="h-11"
					id="email"
					name="email"
					type="email"
					autoComplete="username"
					required
					maxLength={254}
				/>
			</div>
			{!reset && (
				<div className="space-y-2">
					<Label htmlFor="password">Mot de passe</Label>
					<Input
						className="h-11"
						id="password"
						name="password"
						type="password"
						autoComplete="current-password"
						required
					/>
				</div>
			)}
			{message && (
				<p className="text-sm" role="status">
					{message}
				</p>
			)}
			<Button className="min-h-11 w-full" type="submit" disabled={busy}>
				{busy ? 'En cours…' : reset ? 'Recevoir un lien' : 'Se connecter'}
			</Button>
			<button
				className="min-h-11 w-full text-sm underline underline-offset-4"
				type="button"
				disabled={busy}
				onClick={() => {
					setMessage('');
					setReset(!reset);
				}}>
				{reset
					? 'Retour à la connexion'
					: 'Mot de passe oublié ou compte à activer ?'}
			</button>
		</form>
	);
}

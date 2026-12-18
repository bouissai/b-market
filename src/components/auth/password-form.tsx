'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { loginLink } from '@/lib/login-target';
import { useCartStore } from '@/store/useCartStore';
import { passwordChangeSchema, verificationSchema } from '@/types/user';
import { accountRequest } from './account-request';

export function PasswordForm({
	token,
	onSaved,
}: {
	token?: string;
	onSaved?: (message: string) => void;
}) {
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');
	const [done, setDone] = useState(false);
	const guestCart = useCartStore(
		state => state.owner === null && state.cartItems.length > 0,
	);
	const resume = Boolean(token && guestCart);

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		const password = data.get('password');
		if (password !== data.get('confirmPassword')) {
			setMessage('Les mots de passe ne correspondent pas.');
			return;
		}
		const values = token
			? verificationSchema.safeParse({ token, password })
			: passwordChangeSchema.safeParse({
					currentPassword: data.get('currentPassword'),
					password,
				});
		if (!values.success) {
			setMessage(values.error.issues[0].message);
			return;
		}

		setBusy(true);
		setMessage('');
		const result = await accountRequest(
			token ? '/api/auth/verify-email' : '/api/users/me',
			values.data,
		);
		setBusy(false);
		setMessage(result.message);
		if (result.ok) {
			setDone(true);
			onSaved?.(result.message);
			// Les autres appareils ont déjà été déconnectés côté serveur.
			await signOut({ redirect: false });
		}
	}

	if (done) {
		return (
			<div className="space-y-5">
				<p role="status">{message}</p>
				<Button asChild>
					<Link href={resume ? loginLink('/checkout') : '/auth'}>
						{resume
							? 'Me connecter et retrouver mon panier'
							: 'Se connecter'}
					</Link>
				</Button>
			</div>
		);
	}

	return (
		<form className="space-y-5" method="post" onSubmit={submit}>
			{!token && (
				<div className="space-y-2">
					<Label htmlFor="currentPassword">Mot de passe actuel</Label>
					<Input
						className="h-11"
						id="currentPassword"
						name="currentPassword"
						type="password"
						autoComplete="current-password"
						required
					/>
				</div>
			)}
			<div className="space-y-2">
				<Label htmlFor="password">Nouveau mot de passe</Label>
				<Input
					className="h-11"
					id="password"
					name="password"
					type="password"
					aria-describedby="passwordHint"
					autoComplete="new-password"
					minLength={15}
					required
				/>
				<p id="passwordHint" className="text-sm text-foreground/80">
					Choisissez au moins 15 caractères. Utilisez par exemple une
					phrase unique.
				</p>
			</div>
			<div className="space-y-2">
				<Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
				<Input
					className="h-11"
					id="confirmPassword"
					name="confirmPassword"
					type="password"
					autoComplete="new-password"
					minLength={15}
					required
				/>
			</div>
			<p className="text-sm text-foreground/80">
				Vous devrez vous reconnecter sur tous vos appareils.
			</p>
			{message && (
				<p role="alert" className="text-sm">
					{message}
				</p>
			)}
			<Button className="w-full min-h-11" type="submit" disabled={busy}>
				{busy ? 'Enregistrement…' : 'Enregistrer mon mot de passe'}
			</Button>
		</form>
	);
}

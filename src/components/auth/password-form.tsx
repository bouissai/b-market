'use client';

import { useState } from 'react';
import { signOut, useSession } from 'next-auth/react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PasswordInput } from './password-input';
import { AccessError } from './feedback';
import { Label } from '@/components/ui/label';
import { loginLink } from '@/lib/login-target';
import { useCartStore } from '@/store/useCartStore';
import {
	adminMinimum,
	adminPasswordHint,
	customerMinimum,
	passwordChangeSchema,
	verificationSchema,
} from '@/types/user';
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
	const { data: session } = useSession();
	const admin =
		(!token && session?.user?.isAdmin) || message === adminPasswordHint;
	const minimum = admin ? adminMinimum : customerMinimum;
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
				<p
					role="status"
					className="rounded-md border border-emerald-500 bg-emerald-50 p-4 font-medium text-emerald-950">
					{message}
				</p>
				<Button
					asChild
					variant="accent"
					className="min-h-11 whitespace-normal">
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
					<PasswordInput
						id="currentPassword"
						autoComplete="current-password"
					/>
				</div>
			)}
			<div className="space-y-2">
				<Label htmlFor="password">Nouveau mot de passe</Label>
				<PasswordInput
					id="password"
					aria-describedby="passwordHint"
					autoComplete="new-password"
					minLength={minimum}
				/>
				<p id="passwordHint" className="text-sm text-foreground/80">
					{admin
						? adminPasswordHint
						: '5 caractères minimum. Avec moins de 15 caractères, vous recevrez un code par e-mail à chaque connexion.'}
				</p>
			</div>
			<div className="space-y-2">
				<Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
				<PasswordInput
					id="confirmPassword"
					autoComplete="new-password"
					minLength={minimum}
				/>
			</div>
			<p className="text-sm text-foreground/80">
				Vous devrez vous reconnecter sur tous vos appareils.
			</p>
			{message && <AccessError message={message} />}
			<Button
				className="w-full min-h-11"
				variant="accent"
				type="submit"
				disabled={busy}>
				{busy ? 'Enregistrement…' : 'Enregistrer mon mot de passe'}
			</Button>
		</form>
	);
}

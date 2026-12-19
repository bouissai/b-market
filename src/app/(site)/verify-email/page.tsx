'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PasswordForm } from '@/components/auth/password-form';

export default function VerifyEmail() {
	const [token, setToken] = useState<string | null>(null);
	useEffect(() => {
		const value = new URLSearchParams(location.hash.slice(1)).get('token');
		// Le fragment ne transite jamais dans l’URL de la requête HTTP.
		setToken(current => current ?? value ?? '');
		history.replaceState(history.state, '', location.pathname);
	}, []);

	return (
		<div className="mx-auto max-w-lg space-y-6 px-5 py-8 sm:py-14">
			<h1 className="text-3xl font-semibold">Choisir mon mot de passe</h1>
			{token === null ? (
				<p>Chargement…</p>
			) : /^[A-Za-z0-9_-]{43}$/.test(token) ? (
				<PasswordForm token={token} />
			) : (
				<p>
					Lien incomplet ou expiré. Demandez un nouveau lien sur la page de
					connexion.
				</p>
			)}
			<Link
				className="inline-block text-sm underline underline-offset-4"
				href="/auth">
				Retour à la connexion
			</Link>
		</div>
	);
}

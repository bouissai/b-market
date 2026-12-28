'use client';

import { useRef, useState } from 'react';
import { signIn } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { accountRequest } from './account-request';
import { AccessError, MailRequested } from './feedback';
import { PasswordInput } from './password-input';

const unavailable =
	'Connexion indisponible ou trop de tentatives. Réessayez dans quelques minutes.';

export default function SignIn() {
	const [reset, setReset] = useState(false);
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');
	const [sent, setSent] = useState(false);
	const [email, setEmail] = useState('');
	const [challenge, setChallenge] = useState(false);
	const [notice, setNotice] = useState('');
	const code = useRef<HTMLInputElement>(null);
	const password = useRef<HTMLInputElement>(null);

	function back() {
		setSent(false);
		setReset(false);
		setChallenge(false);
		setMessage('');
		setNotice('');
		if (password.current) password.current.value = '';
	}

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (busy) return;
		// Les gestionnaires de mots de passe peuvent remplir les champs
		// sans déclencher l’événement React de saisie.
		const address = String(
			new FormData(event.currentTarget).get('email') ?? '',
		).trim();
		setEmail(address);
		const resend =
			(event.nativeEvent as SubmitEvent).submitter?.getAttribute('name') ===
			'resend';
		setMessage('');
		setNotice('');
		setBusy(true);
		try {
			if (reset) {
				const result = await accountRequest('/api/auth/reset-password', {
					email: address,
				});
				if (result.ok) setSent(true);
				else setMessage(result.message);
				return;
			}
			const result = await signIn('credentials', {
				email: address,
				password: password.current?.value,
				...(challenge && !resend ? { loginCode: code.current?.value } : {}),
				...(resend ? { resend: 'yes' } : {}),
				redirect: false,
			});
			if (result?.code === 'check_email' || result?.code === 'code_recent') {
				setChallenge(true);
				if (resend)
					setNotice(
						result.code === 'code_recent'
							? 'Un code a déjà été envoyé. Patientez une minute avant un nouvel envoi.'
							: 'Un nouveau code a été envoyé. Utilisez le dernier reçu.',
					);
				if (code.current) {
					code.current.value = '';
					code.current.focus();
				}
			} else if (result?.code === 'code_failed') {
				setMessage(
					'Code incorrect, expiré ou déjà utilisé. Vérifiez le dernier code reçu ou demandez-en un autre.',
				);
				code.current?.select();
			} else if (result?.code === 'code_locked') {
				setMessage(
					'Trop d’essais. Attendez 10 minutes avant de demander un autre code.',
				);
			} else if (result?.code === 'code_unavailable') {
				setMessage(
					'Impossible d’envoyer le code de connexion. Réessayez dans quelques minutes.',
				);
			} else if (!result?.ok || result.error) {
				setMessage(
					result?.error === 'CredentialsSignin'
						? 'Vérifiez votre adresse e-mail et votre mot de passe. Après plusieurs essais, attendez 15 minutes ou demandez un lien de réinitialisation. Pour activer votre compte, demandez un lien ci-dessous.'
						: unavailable,
				);
			} else {
				toast({
					title: 'Vous êtes connecté.',
					className: 'border-emerald-500 bg-emerald-50 text-emerald-950',
					duration: 5000,
				});
			}
		} catch {
			setMessage(unavailable);
		} finally {
			setBusy(false);
		}
	}

	if (sent) return <MailRequested email={email} onBack={back} />;
	return (
		<form className="space-y-4 pt-3" method="post" onSubmit={submit}>
			{reset && (
				<p className="text-sm leading-relaxed text-foreground/80">
					Recevez un lien pour activer votre compte ou choisir un nouveau
					mot de passe.
				</p>
			)}
			<div className={challenge ? 'hidden' : 'space-y-2'}>
				<Label htmlFor="email">Adresse e-mail</Label>
				<Input
					className="h-11"
					id="email"
					name="email"
					type="email"
					autoComplete="username"
					value={email}
					onChange={event => setEmail(event.target.value)}
					readOnly={challenge}
					required
					maxLength={254}
				/>
			</div>
			{!reset && (
				<div className={challenge ? 'hidden' : 'space-y-2'}>
					<Label htmlFor="password">Mot de passe</Label>
					<PasswordInput
						refInput={password}
						id="password"
						autoComplete="current-password"
						readOnly={challenge}
					/>
				</div>
			)}
			{challenge && (
				<div className="space-y-3">
					<h2 className="text-lg font-bold">Vérifiez votre boîte mail</h2>
					<p className="text-sm leading-relaxed">
						Saisissez le code envoyé à{' '}
						<strong className="[overflow-wrap:anywhere]">{email}</strong>.
						Il est valable 10 minutes et ne sert qu’une fois. Pensez à
						vérifier les courriers indésirables.
					</p>
					<Label htmlFor="loginCode" className="block">
						Code à 8 chiffres
					</Label>
					<Input
						autoFocus
						className="h-12 tracking-[0.3em] font-mono text-lg"
						id="loginCode"
						ref={code}
						name="loginCode"
						type="text"
						inputMode="numeric"
						pattern="[0-9]{8}"
						autoComplete="one-time-code"
						minLength={8}
						maxLength={8}
						required
					/>
					{notice && (
						<p className="text-sm text-accent" role="status">
							{notice}
						</p>
					)}
				</div>
			)}
			{message && (
				<AccessError
					title={
						reset
							? 'Envoi impossible'
							: challenge
								? 'Vérification impossible'
								: 'Connexion impossible'
					}
					message={message}
				/>
			)}
			<Button
				className="min-h-11 w-full"
				variant="accent"
				type="submit"
				disabled={busy}>
				{busy
					? 'En cours…'
					: reset
						? 'Recevoir un lien'
						: challenge
							? 'Valider le code'
							: 'Se connecter'}
			</Button>
			{challenge && (
				<Button
					variant="outline"
					className="min-h-11 w-full"
					type="submit"
					formNoValidate
					name="resend"
					disabled={busy}>
					Renvoyer le code
				</Button>
			)}
			<button
				className="min-h-11 w-full text-sm underline underline-offset-4"
				type="button"
				disabled={busy}
				onClick={() => {
					if (reset || challenge) back();
					else {
						setMessage('');
						setReset(true);
					}
				}}>
				{reset || challenge
					? 'Retour à la connexion'
					: 'Mot de passe oublié ou compte à activer ?'}
			</button>
		</form>
	);
}

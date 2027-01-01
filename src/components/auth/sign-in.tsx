'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { signIn } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { rememberedSessionDays } from '@/types/user';
import { accountRequest } from './account-request';
import {
	AdminEnrollment,
	beginEnrollment,
	type Enrollment,
} from './admin-enrollment';
import { AccessError, MailRequested } from './feedback';
import { PasswordInput } from './password-input';

type Step =
	| 'login'
	| 'reset'
	| 'sent'
	| 'email'
	| 'setupEmail'
	| 'totp'
	| 'recovery'
	| { enrollment: Enrollment; replacing: boolean };

const unavailable =
	'Connexion indisponible ou trop de tentatives. Réessayez dans quelques minutes.';
const expired =
	'La configuration a expiré. Reconnectez-vous et enregistrez uniquement les codes de la nouvelle configuration.';
const failures = new Map([
	[
		'code_failed',
		'Code incorrect, expiré ou déjà utilisé. Vérifiez le dernier code reçu ou demandez-en un autre.',
	],
	[
		'code_locked',
		'Trop d’essais. Attendez 10 minutes avant de demander un autre code.',
	],
	[
		'code_unavailable',
		'Impossible d’envoyer le code de connexion. Réessayez dans quelques minutes.',
	],
	[
		'mfa_failed',
		'Code incorrect, expiré ou déjà utilisé. Attendez le prochain code de votre application, puis réessayez.',
	],
	[
		'mfa_unavailable',
		'La double authentification est momentanément indisponible. Réessayez dans quelques minutes.',
	],
	[
		'recovery_failed',
		'Code de secours incorrect ou déjà utilisé. Vérifiez le code ou utilisez-en un autre.',
	],
	[
		'rate_limited',
		'Trop de tentatives. Patientez 15 minutes avant de réessayer.',
	],
	[
		'credentials',
		'Vérifiez votre adresse e-mail et votre mot de passe. Après plusieurs essais, attendez 15 minutes. Vous pouvez aussi demander un lien d’activation ou de réinitialisation ci-dessous.',
	],
]);

export default function SignIn() {
	const [step, setStep] = useState<Step>('login');
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');
	const [email, setEmail] = useState('');
	const [notice, setNotice] = useState('');
	const code = useRef<HTMLInputElement>(null);
	const password = useRef<HTMLInputElement>(null);
	const reset = step === 'reset';
	const challenge = step !== 'login' && !reset;
	const byEmail = step === 'email' || step === 'setupEmail';
	const setup = typeof step === 'object' ? step : null;

	const back = useCallback((error = '') => {
		setStep('login');
		setMessage(error);
		setNotice('');
		if (password.current) password.current.value = '';
		if (code.current) code.current.value = '';
	}, []);

	// Effacer aussi les données temporaires lors du retour via l’historique.
	useEffect(() => {
		const restore = (event: PageTransitionEvent) => {
			if (event.persisted) back();
		};
		window.addEventListener('pageshow', restore);
		return () => window.removeEventListener('pageshow', restore);
	}, [back]);

	useEffect(() => {
		if (!setup || busy) return;
		const remaining = Date.parse(setup.enrollment.expiresAt) - Date.now();
		const timer = setTimeout(() => back(expired), Math.max(0, remaining));
		return () => clearTimeout(timer);
	}, [setup, busy, back]);

	function handleCode(value: string, resend: boolean) {
		switch (value) {
			case 'setup_email':
			case 'setup_recent':
			case 'check_email':
			case 'code_recent':
				setStep(value.startsWith('setup_') ? 'setupEmail' : 'email');
				if (value.endsWith('_recent'))
					setNotice(
						'Un code a déjà été envoyé. Patientez une minute avant un nouvel envoi.',
					);
				else if (resend)
					setNotice(
						'Un nouveau code a été envoyé. Utilisez le dernier reçu.',
					);
				if (code.current) {
					code.current.value = '';
					code.current.focus();
				}
				break;
			case 'mfa_required':
				setStep('totp');
				break;
			case 'setup_expired':
				back(expired);
				break;
			case 'credentials':
				back(failures.get(value));
				break;
			default:
				setMessage(failures.get(value) ?? unavailable);
				code.current?.focus();
				code.current?.select();
		}
	}

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (busy) return;
		// Les gestionnaires de mots de passe peuvent remplir les champs
		// sans déclencher l’événement React de saisie.
		const form = new FormData(event.currentTarget);
		const address = String(form.get('email') ?? '').trim();
		const secret = password.current?.value ?? '';
		const input = code.current?.value.trim() ?? '';
		const resend =
			byEmail &&
			(event.nativeEvent as SubmitEvent).submitter?.getAttribute('name') ===
				'resend';
		setEmail(address);
		setMessage('');
		setNotice('');
		setBusy(true);
		try {
			if (reset) {
				const result = await accountRequest('/api/auth/reset-password', {
					email: address,
				});
				if (result.ok) setStep('sent');
				else setMessage(result.message);
				return;
			}
			if (step === 'recovery' || (step === 'setupEmail' && !resend)) {
				const proof =
					step === 'recovery'
						? {
								recoveryCode: input
									.replaceAll('-', '')
									.toUpperCase()
									.replace(/(.{5})(?=.)/g, '$1-'),
							}
						: { loginCode: input };
				const result = await beginEnrollment(address, secret, proof);
				if (result.enrollment) {
					if (Date.parse(result.enrollment.expiresAt) <= Date.now())
						return back(expired);
					setStep({
						enrollment: result.enrollment,
						replacing: step === 'recovery',
					});
				} else handleCode(result.code, false);
				return;
			}
			if (setup) {
				if (Date.parse(setup.enrollment.expiresAt) <= Date.now())
					return back(expired);
				if (!form.has('savedCodes')) {
					setMessage('Conservez vos codes de secours avant de continuer.');
					return;
				}
			}
			const result = await signIn('credentials', {
				email: address,
				password: secret,
				...(form.get('remember') === 'yes' ? { remember: 'yes' } : {}),
				...(step === 'email' && !resend ? { loginCode: input } : {}),
				...(resend ? { resend: 'yes' } : {}),
				...(step === 'totp' || setup ? { totp: input } : {}),
				...(setup ? { enrollmentToken: setup.enrollment.token } : {}),
				redirect: false,
			});
			if (result?.code) handleCode(result.code, resend);
			else if (!result?.ok || result.error) {
				if (result?.error === 'CredentialsSignin')
					handleCode('credentials', false);
				else setMessage(unavailable);
			} else {
				back();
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

	if (step === 'sent')
		return <MailRequested email={email} onBack={() => back()} />;
	return (
		<form
			className="space-y-4 pt-3 min-w-0"
			method="post"
			onSubmit={submit}
			aria-busy={busy}>
			{reset && (
				<p className="text-sm leading-relaxed text-foreground/80">
					Recevez un lien pour activer votre compte ou changer votre mot de
					passe. L’autorisation de réserver se demande au comptoir.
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
					readOnly={challenge || busy}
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
						readOnly={challenge || busy}
					/>
				</div>
			)}
			{byEmail && (
				<div className="space-y-3">
					<h2 className="text-lg font-bold">Vérifiez votre boîte mail</h2>
					<p className="text-sm leading-relaxed" id="mailInstructions">
						{step === 'setupEmail' &&
							'Avant de configurer votre application d’authentification, confirmez votre adresse e-mail. '}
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
						aria-describedby="mailInstructions"
						minLength={8}
						maxLength={8}
						required
					/>
					{notice && (
						<p className="text-sm" role="status">
							{notice}
						</p>
					)}
				</div>
			)}
			{step === 'recovery' && (
				<div className="space-y-3">
					<h2 className="text-lg font-bold">Retrouver votre accès</h2>
					<p className="text-sm leading-relaxed" id="recoveryInstructions">
						Entrez l’un des codes conservés lors de votre dernière
						configuration. Vous pourrez ensuite associer une nouvelle
						application.
					</p>
					<Label className="block" htmlFor="recoveryCode">
						Code de secours
					</Label>
					<Input
						autoFocus
						ref={code}
						id="recoveryCode"
						name="recoveryCode"
						type="text"
						autoComplete="off"
						autoCapitalize="characters"
						spellCheck={false}
						autoCorrect="off"
						pattern="[A-Fa-f0-9]{5}(-?[A-Fa-f0-9]{5}){3}"
						maxLength={23}
						minLength={20}
						className="font-mono h-12 uppercase"
						aria-describedby="recoveryInstructions recoveryFormat"
						required
					/>
					<p id="recoveryFormat" className="text-sm">
						4 groupes de 5 caractères, de 0 à 9 et de A à F, avec ou sans
						tirets.
					</p>
				</div>
			)}
			{setup && (
				<AdminEnrollment
					data={setup.enrollment}
					replacing={setup.replacing}
				/>
			)}
			{(step === 'totp' || setup) && (
				<div className="space-y-3">
					{!setup && (
						<h2 className="text-lg font-bold">
							Vérifiez votre connexion
						</h2>
					)}
					<p className="text-sm leading-relaxed" id="totpInstructions">
						Saisissez le code affiché pour B Market dans votre application
						d’authentification.
					</p>
					<Label className="block" htmlFor="totp">
						Code à 6 chiffres
					</Label>
					<Input
						autoFocus={!setup}
						ref={code}
						id="totp"
						name="totp"
						type="text"
						inputMode="numeric"
						autoComplete="one-time-code"
						aria-describedby="totpInstructions"
						pattern="[0-9]{6}"
						minLength={6}
						maxLength={6}
						className="h-12 tracking-[0.3em] font-mono text-lg"
						required
					/>
				</div>
			)}
			{(step === 'totp' || setup) && (
				<label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
					<input
						type="checkbox"
						name="remember"
						autoComplete="off"
						value="yes"
						disabled={busy}
						className="size-5 shrink-0 cursor-pointer accent-accent"
					/>
					<span>
						<span className="block font-medium">
							Se souvenir de moi pendant {rememberedSessionDays} jours
						</span>
						<span className="text-muted-foreground">
							À éviter sur un appareil partagé.
						</span>
					</span>
				</label>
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
				className="min-h-11 w-full whitespace-normal"
				variant={challenge ? 'default' : 'accent'}
				type="submit"
				disabled={busy}>
				{busy
					? 'En cours…'
					: reset
						? 'Recevoir un lien'
						: setup
							? 'Confirmer et me connecter'
							: step === 'recovery'
								? 'Configurer une nouvelle application'
								: challenge
									? 'Valider le code'
									: 'Se connecter'}
			</Button>
			{byEmail && (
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
			{(step === 'totp' || step === 'recovery') && (
				<Button
					variant="outline"
					type="button"
					className="w-full min-h-11 whitespace-normal"
					disabled={busy}
					onClick={() => {
						setMessage('');
						setStep(step === 'totp' ? 'recovery' : 'totp');
					}}>
					{step === 'totp'
						? 'Utiliser un code de secours'
						: 'Utiliser mon application'}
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
						setStep('reset');
					}
				}}>
				{reset || challenge
					? 'Retour à la connexion'
					: 'Mot de passe oublié ou compte à activer ?'}
			</button>
		</form>
	);
}

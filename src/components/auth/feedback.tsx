'use client';
import { useEffect, useRef } from 'react';
import { AlertCircle, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function AccessError({
	message,
	title,
}: {
	message: string;
	title?: string;
}) {
	const alert = useRef<HTMLDivElement>(null);
	useEffect(() => {
		alert.current?.scrollIntoView({ block: 'nearest' });
	}, [message]);
	return (
		<div
			role="alert"
			ref={alert}
			className="flex items-start gap-3 rounded-md border border-red-400 bg-red-50 px-3 py-3 text-sm text-red-950">
			<AlertCircle aria-hidden size={20} className="shrink-0 text-red-800" />
			<div>
				{title && <strong className="block mb-1 text-base">{title}</strong>}
				{message}
			</div>
		</div>
	);
}

export function MailRequested({
	email,
	registration = false,
	fromCart = false,
	onBack,
}: {
	email: string;
	registration?: boolean;
	fromCart?: boolean;
	onBack: () => void;
}) {
	const panel = useRef<HTMLDivElement>(null);
	useEffect(() => {
		panel.current?.focus({ preventScroll: true });
		panel.current?.scrollIntoView({ block: 'center' });
	}, []);
	return (
		<div
			ref={panel}
			tabIndex={-1}
			className="my-5 rounded-lg border border-accent/40 bg-card p-5 space-y-4 focus:outline-none">
			<MailCheck aria-hidden className="text-accent" size={32} />
			<div role="status" className="space-y-3">
				<h2 className="font-bold text-xl">Vérifiez vos e-mails</h2>
				<p className="text-sm leading-relaxed">
					Votre demande est enregistrée pour{' '}
					<strong className="block [overflow-wrap:anywhere]">
						{email}
					</strong>
				</p>
				<p className="text-sm leading-relaxed">
					{registration
						? 'Si cette adresse reste à confirmer, vous recevrez un lien pour choisir votre mot de passe.'
						: 'Si un compte correspond à cette adresse, vous recevrez un lien pour choisir un nouveau mot de passe.'}{' '}
					Le lien est valable <strong>24 heures</strong>.
					{fromCart
						? ' Ouvrez-le dans ce navigateur pour retrouver votre panier.'
						: ''}
				</p>
			</div>
			<p className="border-l-2 border-accent pl-3 text-sm leading-relaxed">
				Rien reçu ? Vérifiez vos{' '}
				<strong>courriers indésirables (spams)</strong> et patientez
				quelques minutes.
				{registration
					? ' Si votre compte est déjà activé, utilisez l’onglet Connexion.'
					: ''}
			</p>
			<Button
				variant="outline"
				type="button"
				className="w-full min-h-11 whitespace-normal"
				onClick={onBack}>
				{registration
					? 'Modifier mon adresse e-mail'
					: 'Retour à la connexion'}
			</Button>
		</div>
	);
}

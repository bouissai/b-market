'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Download } from 'lucide-react';
import { z } from 'zod';
import { Button } from '@/components/ui/button';

const enrollmentSchema = z.object({
	token: z.string().min(1),
	// Le QR contient la clé du compte. Ne jamais le confier à un service d’images.
	qr: z.string().regex(/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/),
	secret: z.string().regex(/^[A-Z2-7]+=*$/i),
	recoveryCodes: z
		.array(z.string().regex(/^[A-F0-9]{5}(-?[A-F0-9]{5}){3}$/i))
		.length(8),
	expiresAt: z.iso.datetime({ offset: true }),
});

export type Enrollment = z.infer<typeof enrollmentSchema>;

export async function beginEnrollment(
	email: string,
	password: string,
	proof: { loginCode: string } | { recoveryCode: string },
) {
	const response = await fetch('/api/security/admin-enrollment', {
		method: 'POST',
		mode: 'same-origin',
		// Avec « no-referrer », Safari envoie Origin: null pour ce POST.
		// Le proxy exige l’origine du site, sans le chemin ni les paramètres.
		referrerPolicy: 'strict-origin',
		redirect: 'error',
		cache: 'no-store',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ email, password, ...proof }),
	});
	if (response.status === 429) return { code: 'rate_limited' } as const;
	const data: unknown = await response.json();
	if (!response.ok) {
		const failure = z.object({ code: z.string() }).safeParse(data);
		return {
			code: failure.success ? failure.data.code : 'mfa_unavailable',
		} as const;
	}
	const parsed = enrollmentSchema.safeParse(data);
	if (!parsed.success) return { code: 'mfa_unavailable' } as const;
	return { enrollment: parsed.data } as const;
}

export function AdminEnrollment({
	data,
	replacing,
}: {
	data: Enrollment;
	replacing: boolean;
}) {
	const heading = useRef<HTMLHeadingElement>(null);
	const [downloadFailed, setDownloadFailed] = useState(false);
	useEffect(() => {
		heading.current?.focus({ preventScroll: true });
		heading.current?.scrollIntoView({ block: 'start' });
	}, []);

	function download() {
		setDownloadFailed(false);
		const text = [
			'B Market · Codes de secours administrateur',
			'Gardez ces codes en lieu sûr, séparément de votre mot de passe.',
			'Après une nouvelle configuration, remplacez les anciens codes.',
			'',
			...data.recoveryCodes,
			'',
		].join('\r\n');
		try {
			const link = document.createElement('a');
			const url = URL.createObjectURL(
				new Blob([text], { type: 'text/plain;charset=utf-8' }),
			);
			try {
				link.href = url;
				link.download = 'b-market-codes-de-secours.txt';
				document.body.appendChild(link);
				link.click();
			} finally {
				link.remove();
				setTimeout(() => URL.revokeObjectURL(url), 1000);
			}
		} catch {
			setDownloadFailed(true);
		}
	}

	return (
		<div className="space-y-5 text-sm leading-relaxed">
			<div className="space-y-1">
				<h2
					ref={heading}
					tabIndex={-1}
					className="text-xl font-semibold focus:outline-none">
					{replacing
						? 'Remplacer votre application'
						: 'Sécuriser votre accès administrateur'}
				</h2>
				<p>
					Terminez avant{' '}
					<time className="font-semibold" dateTime={data.expiresAt}>
						{new Date(data.expiresAt).toLocaleTimeString('fr-FR', {
							hour: '2-digit',
							minute: '2-digit',
						})}
					</time>
					.
					{replacing &&
						' La validation remplacera votre ancienne clé et tous vos anciens codes de secours.'}
				</p>
			</div>
			<section className="space-y-2">
				<h3 className="font-bold text-base">
					1. Ajoutez B Market à votre application
				</h3>
				<p>
					Dans votre application d’authentification, ajoutez un compte et
					scannez ce QR code. Gardez cette page ouverte.
				</p>
				<Image
					src={data.qr}
					alt="QR code à scanner avec votre application d’authentification"
					width={224}
					height={224}
					className="mx-auto w-full max-w-56 rounded-md bg-white p-2"
					unoptimized
				/>
				<p>
					Sur le même téléphone, choisissez la saisie manuelle et entrez
					cette clé en mode temporel (TOTP).
				</p>
				<code
					className="block rounded bg-muted p-3 break-all font-mono select-all text-center"
					dir="ltr">
					{data.secret}
				</code>
				<p className="font-medium">
					Ne partagez jamais cette clé ni le QR code.
				</p>
			</section>
			<section className="space-y-3">
				<h3 className="font-bold text-base">
					2. Conservez vos codes de secours
				</h3>
				<p>
					Ces codes vous permettront de retrouver l’accès en cas de perte
					du téléphone. Rangez-les à part de votre mot de passe. Ils ne
					seront plus affichés après validation.
				</p>
				<ul
					className="grid gap-1 rounded-md bg-muted p-3 text-center font-mono text-sm sm:text-xs sm:grid-cols-2"
					dir="ltr">
					{data.recoveryCodes.map(code => (
						<li key={code} className="break-all">
							{code}
						</li>
					))}
				</ul>
				<Button
					type="button"
					className="w-full min-h-11 whitespace-normal"
					variant="outline"
					onClick={download}>
					<Download aria-hidden /> Télécharger les codes (.txt)
				</Button>
				{downloadFailed && (
					<p role="alert">
						Téléchargement impossible. Notez les huit codes avant de
						continuer.
					</p>
				)}
				<label className="flex items-start gap-3 cursor-pointer min-h-11 py-1 font-medium">
					<input
						type="checkbox"
						name="savedCodes"
						required
						autoComplete="off"
						className="size-5 shrink-0 accent-primary"
					/>
					J’ai enregistré mes huit codes de secours en lieu sûr.
				</label>
			</section>
			<h3 className="font-bold text-base">
				3. Vérifiez le code de l’application
			</h3>
		</div>
	);
}

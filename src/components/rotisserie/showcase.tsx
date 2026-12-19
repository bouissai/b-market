'use client';
import { useEffect, useRef, useState } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { Brand } from '@/components/brand';
import { useBoard } from './use-board';
import { money } from '@/lib/rotisserie';
export function Showcase() {
	const { data, offline } = useBoard(false, true);
	const s = data?.service;
	const [full, setFull] = useState(false);
	const [hint, setHint] = useState('');
	const screen = useRef<HTMLElement>(null);
	useEffect(() => {
		let lock: WakeLockSentinel | undefined;
		let cancelled = false;
		async function awake() {
			if (document.hidden || !('wakeLock' in navigator)) return;
			try {
				const value = await navigator.wakeLock.request('screen');
				if (cancelled) await value.release();
				else lock = value;
			} catch {
				/* Les réglages de la tablette restent prioritaires. */
			}
		}
		function changed() {
			setFull(Boolean(document.fullscreenElement));
		}
		void awake();
		document.addEventListener('visibilitychange', awake);
		document.addEventListener('fullscreenchange', changed);
		return () => {
			cancelled = true;
			void lock?.release();
			document.removeEventListener('visibilitychange', awake);
			document.removeEventListener('fullscreenchange', changed);
		};
	}, []);
	async function toggle() {
		try {
			if (document.fullscreenElement) await document.exitFullscreen();
			else await screen.current?.requestFullscreen();
		} catch {
			setHint(
				'Ajoutez cette page à l’écran d’accueil de la tablette pour masquer la barre du navigateur.',
			);
		}
	}
	return (
		<main
			ref={screen}
			className="relative min-h-dvh bg-[#16130f] text-[#fff6e6] flex flex-col items-center justify-center text-center p-[min(4vw,4vh)] gap-[min(3vh,3vw)] [&_.shop-logo]:max-h-[9vh] [&_.shop-logo]:object-contain">
			<button
				type="button"
				className="absolute top-2 right-2 p-3 text-white/70 hover:text-white"
				aria-label={full ? 'Quitter le plein écran' : 'Plein écran'}
				onClick={toggle}>
				{full ? <Minimize /> : <Maximize />}
			</button>
			<Brand />
			<h1 className="uppercase tracking-widest text-[clamp(1rem,3vw,2.1rem)] font-bold">
				Poulets rôtis du jour
			</h1>
			{offline ? (
				<p className="text-3xl">Disponibilités à vérifier au comptoir</p>
			) : !data ? (
				<p>Vérification en cours…</p>
			) : !s ? (
				<p className="text-3xl">Pas de fournée annoncée</p>
			) : s.left > 0 ? (
				<>
					<div className="text-[#ffbf56] font-extrabold text-[min(41vw,34vh)] leading-none">
						{s.left}
					</div>
					<p className="text-[clamp(1.4rem,min(5vw,7.5vh),4.5rem)] font-extrabold">
						{s.left === 1 ? 'poulet disponible' : 'poulets disponibles'}
					</p>
					<p className="text-[clamp(1rem,3vw,2rem)]">
						{money(s.priceCents)} TTC la pièce ·{' '}
						{s.ready
							? s.left === 1
								? 'Prêt à retirer'
								: 'Prêts à retirer'
							: 'En cuisson'}
					</p>
				</>
			) : (
				<p className="text-[#ffbf56] text-[clamp(2rem,7vw,6rem)] font-bold leading-tight max-w-4xl">
					Tous les poulets sont réservés ou vendus
				</p>
			)}
			{data && !offline && (
				<p className="text-neutral-300 text-[clamp(0.85rem,3vh,1.25rem)]">
					Mise à jour à {data.now}
				</p>
			)}
			{hint && <p role="status">{hint}</p>}
		</main>
	);
}

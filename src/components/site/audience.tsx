'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { originOf, sectionOf } from '@/lib/audience';

const optOut = 'bmarket-sans-statistiques';
function disabled() {
	try {
		return (
			navigator.doNotTrack === '1' ||
			(navigator as Navigator & { globalPrivacyControl?: boolean })
				.globalPrivacyControl === true ||
			localStorage.getItem(optOut) === '1'
		);
	} catch {
		return true;
	}
}
export function Audience() {
	const path = usePathname();
	const first = useRef(true);
	useEffect(() => {
		const page = sectionOf(path);
		if (!page || disabled()) return;
		function collect() {
			if (document.visibilityState !== 'visible') return;
			document.removeEventListener('visibilitychange', collect);
			if (disabled()) return;
			const source = first.current ? originOf(document.referrer) : 'direct';
			first.current = false;
			void fetch('/api/audience', {
				method: 'POST',
				credentials: 'omit',
				referrerPolicy: 'no-referrer',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ page, source }),
				keepalive: true,
			}).catch(() => {});
		}
		const timer = setTimeout(() => {
			if (document.visibilityState === 'visible') collect();
			else document.addEventListener('visibilitychange', collect);
		}, 180);
		return () => {
			clearTimeout(timer);
			document.removeEventListener('visibilitychange', collect);
		};
	}, [path]);
	return null;
}
export function AudiencePreference() {
	const [off, setOff] = useState<boolean | null>(null);
	const [message, setMessage] = useState('');
	useEffect(() => setOff(disabled()), []);
	function toggle() {
		try {
			if (off) localStorage.removeItem(optOut);
			else localStorage.setItem(optOut, '1');
			const stopped = disabled();
			setOff(stopped);
			setMessage(
				stopped
					? off
						? 'Votre navigateur indique un refus de suivi.'
						: 'Votre choix est enregistré pour ce navigateur.'
					: 'La mesure reprendra sur la prochaine page.',
			);
		} catch {
			setMessage(
				'Le navigateur bloque le stockage. La mesure est désactivée.',
			);
		}
	}
	return (
		<div>
			<button
				type="button"
				className="text-accent font-bold underline underline-offset-4 py-2"
				onClick={toggle}
				disabled={off === null}>
				{off
					? 'Réactiver la mesure sur ce navigateur'
					: 'Refuser la mesure sur ce navigateur'}
			</button>
			<p role="status">{message}</p>
		</div>
	);
}

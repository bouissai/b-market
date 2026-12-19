'use client';
import { loginLink } from '@/lib/login-target';
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
	type ReactNode,
} from 'react';
import {
	BellRing,
	ArrowUpRight,
	RefreshCw,
	Volume2,
	VolumeX,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from '@/hooks/use-toast';
import type { OrderPulse, QueuePage } from '@/lib/order-queue';
import type { OrderQueue } from '@/lib/order-flow';

function chime(context: AudioContext) {
	for (const [index, frequency] of [659, 880, 1175].entries()) {
		const start = context.currentTime + index * 0.17;
		const tone = context.createOscillator(),
			gain = context.createGain();
		tone.frequency.value = frequency;
		gain.gain.setValueAtTime(0, start);
		gain.gain.linearRampToValueAtTime(0.22, start + 0.015);
		gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.54);
		tone.connect(gain).connect(context.destination);
		tone.start(start);
		tone.stop(start + 0.56);
	}
}

interface LiveState {
	sound: boolean;
	toggleSound: () => void;
	pulse: OrderPulse | null;
	disconnected: boolean;
	lastCheck: number;
	refresh: () => void;
	tick: number;
}
const Live = createContext<LiveState>({
	pulse: null,
	sound: false,
	toggleSound: () => {},
	disconnected: false,
	lastCheck: 0,
	refresh: () => {},
	tick: 0,
});
export const useLiveOrders = () => useContext(Live);
export function LiveOrders({ children }: { children: ReactNode }) {
	const [pulse, setPulse] = useState<OrderPulse | null>(null);
	const [lastCheck, setLastCheck] = useState(0);
	const [disconnected, setDisconnected] = useState(false);
	const [tick, setTick] = useState(0);
	const latest = useRef<number | null>(null);
	const lastRoast = useRef<number | null>(null);
	const audio = useRef<AudioContext | null>(null);
	const [sound, setSound] = useState(false);
	useEffect(
		() => () => {
			const ctx = audio.current;
			if (ctx) {
				ctx.onstatechange = null;
				void ctx.close();
				audio.current = null;
			}
		},
		[],
	);
	async function toggleSound() {
		try {
			if (sound && audio.current) {
				const ctx = audio.current;
				audio.current = null;
				ctx.onstatechange = null;
				setSound(false);
				await ctx.close();
				return;
			}
			const ctx = audio.current ?? new AudioContext();
			audio.current = ctx;
			ctx.onstatechange = () => setSound(ctx.state === 'running');
			await ctx.resume();
			if (ctx.state !== 'running') throw Error();
			setSound(true);
			chime(ctx);
			toast({
				title: 'Son activé dans cet onglet',
				description:
					'Gardez cette page ouverte. Si vous n’entendez pas les trois notes, vérifiez le volume.',
			});
		} catch {
			setSound(false);
			toast({
				title: 'Son indisponible',
				description: 'Vérifiez les autorisations audio du navigateur.',
			});
		}
	}
	const refresh = useCallback(() => setTick(t => t + 1), []);
	useEffect(() => {
		let request: AbortController | undefined;
		async function check() {
			if ((document.hidden && audio.current?.state !== 'running') || request)
				return;
			const controller = new AbortController();
			request = controller;
			const timeout = setTimeout(() => controller.abort(), 9000);
			try {
				const response = await fetch('/api/admin/orders', {
					cache: 'no-store',
					signal: controller.signal,
				});
				if (response.status === 401 || response.status === 403) {
					window.location.replace(loginLink(window.location.pathname));
					return;
				}
				if (!response.ok) throw Error();
				const update: OrderPulse = await response.json();
				if (controller.signal.aborted) return;
				const incoming =
					latest.current !== null && update.latest > latest.current;
				const roast =
					lastRoast.current !== null &&
					update.latestRoast > lastRoast.current;
				lastRoast.current = Math.max(
					lastRoast.current ?? 0,
					update.latestRoast ?? 0,
				);
				if ((incoming || roast) && audio.current?.state === 'running') {
					try {
						chime(audio.current);
					} catch {
						setSound(false);
					}
				}
				if (roast)
					toast({
						title: 'Nouvelle réservation de poulet rôti',
						description: 'Consultez la rôtisserie.',
					});
				if (incoming)
					toast({
						title: 'Nouvelle réservation n°' + update.latest,
						description: 'La file des commandes a été actualisée.',
					});
				latest.current = Math.max(latest.current ?? 0, update.latest);
				setLastCheck(Date.now());
				setPulse(update);
				setDisconnected(false);
			} catch {
				if (request === controller) setDisconnected(true);
			} finally {
				clearTimeout(timeout);
				request = undefined;
			}
		}
		void check();
		const id = setInterval(check, 15000);
		document.addEventListener('visibilitychange', check);
		window.addEventListener('online', check);
		return () => {
			clearInterval(id);
			document.removeEventListener('visibilitychange', check);
			window.removeEventListener('online', check);
			request?.abort();
			request = undefined;
		};
	}, [tick]);
	return (
		<Live.Provider
			value={{
				pulse,
				disconnected,
				lastCheck,
				refresh,
				tick,
				sound,
				toggleSound,
			}}>
			{children}
		</Live.Provider>
	);
}

export function SoundControl() {
	const { sound, toggleSound } = useLiveOrders();
	const label = sound
		? 'Couper le son des commandes'
		: 'Activer et tester le son des commandes';
	return (
		<button
			type="button"
			className={
				'ml-auto shrink-0 rounded-md h-10 px-2 inline-flex items-center gap-2 text-sm font-bold ' +
				(sound
					? 'bg-emerald-100 text-emerald-900'
					: 'bg-stone-100 text-stone-800')
			}
			onClick={toggleSound}
			aria-label={label}
			title={label}
			aria-pressed={sound}>
			{sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
			<span className="hidden sm:inline">
				{sound ? 'Son activé' : 'Activer le son'}
			</span>
		</button>
	);
}
export function QueueShortcut() {
	const { pulse, disconnected, refresh } = useLiveOrders();
	if (disconnected)
		return (
			<button
				type="button"
				className="ml-auto flex items-center gap-2 text-sm text-red-800"
				onClick={refresh}>
				<RefreshCw size={17} /> Reconnecter
			</button>
		);
	return (
		<Link
			href="/admin/orders?status=pending"
			className={
				'shrink-0 flex gap-2 items-center px-2 py-2 rounded-md text-sm font-bold ' +
				(pulse?.pending
					? 'bg-amber-100 text-amber-950'
					: 'text-stone-700 hover:bg-stone-100')
			}>
			<BellRing size={17} aria-hidden />
			<span aria-live="polite">
				{pulse ? pulse.pending + ' à confirmer' : 'Commandes'}
			</span>
		</Link>
	);
}
export function LiveOverview() {
	const { pulse, disconnected } = useLiveOrders();
	return (
		<Link
			href={pulse?.issues ? '/admin/orders?status=issues' : '/admin/orders'}
			className="p-5 mb-6 rounded-lg flex gap-6 justify-between items-center text-white bg-[#282018] hover:bg-stone-800">
			<div>
				<p className="font-bold text-lg">
					{pulse
						? pulse.pending +
							' à confirmer · ' +
							(pulse.waiting
								? pulse.waiting + ' en attente du client · '
								: '') +
							pulse.preparing +
							' en préparation · ' +
							pulse.ready +
							' au retrait'
						: 'Commandes en cours'}
				</p>
				<p className="mt-1 text-sm text-amber-100">
					{disconnected
						? 'Connexion interrompue'
						: pulse?.issues
							? 'Envoi de courriel à vérifier'
							: 'Ouvrir la file des commandes'}
				</p>
			</div>
			<ArrowUpRight className="shrink-0" aria-hidden />
		</Link>
	);
}
export function useOrderQueue(key: OrderQueue, q: string, page: number) {
	const { pulse, tick } = useLiveOrders();
	const [result, setResult] = useState<{ data: QueuePage; filter: string }>();
	const [failed, setFailed] = useState(false);
	const filter = JSON.stringify({ key, q, page });
	useEffect(() => {
		const request = new AbortController();
		const timer = setTimeout(
			async () => {
				try {
					const response = await fetch('/api/admin/orders', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						cache: 'no-store',
						body: filter,
						signal: request.signal,
					});
					if (!response.ok) throw Error();
					const data = await response.json();
					if (!request.signal.aborted) {
						setResult({ data, filter });
						setFailed(false);
					}
				} catch {
					if (!request.signal.aborted) setFailed(true);
				}
			},
			q ? 240 : 0,
		);
		return () => {
			clearTimeout(timer);
			request.abort();
		};
	}, [filter, q, pulse?.revision, tick]);
	return { data: result?.filter === filter ? result.data : undefined, failed };
}

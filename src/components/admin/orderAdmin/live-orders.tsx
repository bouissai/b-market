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
import { BellRing, ArrowUpRight, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { toast } from '@/hooks/use-toast';
import type { OrderPulse, QueuePage } from '@/lib/order-queue';
import type { OrderQueue } from '@/lib/order-flow';

interface LiveState {
	pulse: OrderPulse | null;
	disconnected: boolean;
	lastCheck: number;
	refresh: () => void;
	tick: number;
}
const Live = createContext<LiveState>({
	pulse: null,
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
	const refresh = useCallback(() => setTick(t => t + 1), []);
	useEffect(() => {
		let request: AbortController | undefined;
		async function check() {
			if (document.hidden || request) return;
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
				if (latest.current !== null && update.latest > latest.current)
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
		<Live.Provider value={{ pulse, disconnected, lastCheck, refresh, tick }}>
			{children}
		</Live.Provider>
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
				'ml-auto shrink-0 flex gap-2 items-center px-3 py-2 rounded-md text-sm font-bold ' +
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

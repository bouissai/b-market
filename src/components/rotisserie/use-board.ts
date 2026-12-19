'use client';
import { useEffect, useCallback, useState, useRef } from 'react';
import type { Board, StaffRoast, OnlineRoast } from '@/lib/rotisserie';
export function useBoard(staff: boolean, display = false) {
	const path = staff
		? '/api/admin/rotisserie'
		: display
			? '/api/rotisserie?vitrine=1'
			: '/api/rotisserie';
	const [data, setData] = useState<Board | null>(null),
		[offline, setOffline] = useState(false),
		[saving, setSaving] = useState(false),
		[error, setError] = useState(''),
		[notice, setNotice] = useState('');
	const current = useRef(0),
		working = useRef(false);
	const refresh = useCallback(async () => {
		const n = ++current.current;
		try {
			const res = await fetch(path, {
				credentials: display ? 'omit' : 'same-origin',
				cache: 'no-store',
				signal: AbortSignal.timeout(7500),
			});
			if (!res.ok) {
				if (staff && (res.status === 401 || res.status === 403))
					setData(null);
				throw Error();
			}
			const response: Board = await res.json();
			if (n === current.current) {
				setData(response);
				setOffline(false);
			}
		} catch {
			if (n === current.current) setOffline(true);
		}
	}, [path, display, staff]);
	useEffect(() => {
		const generation = current;
		let stopped = false;
		let timer: ReturnType<typeof setTimeout>;
		let cycle = 0;
		async function check() {
			const run = ++cycle;
			clearTimeout(timer);
			if (!document.hidden && !working.current) await refresh();
			if (!stopped && run === cycle)
				timer = setTimeout(check, staff || display ? 5500 : 15000);
		}
		void check();
		document.addEventListener('visibilitychange', check);
		return () => {
			stopped = true;
			++generation.current;
			clearTimeout(timer);
			document.removeEventListener('visibilitychange', check);
		};
	}, [refresh, staff, display]);
	async function save(input: StaffRoast | OnlineRoast, success: string) {
		if (working.current) return false;
		working.current = true;
		++current.current;
		setSaving(true);
		setError('');
		setNotice('');
		try {
			const res = await fetch(path, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(input),
				signal: AbortSignal.timeout(14000),
			});
			const body = await res.json();
			if (!res.ok) {
				setError(body.message || 'Vérifiez les informations.');
				return false;
			}
			setNotice(success);
			return true;
		} catch {
			setError(
				'Enregistrement incertain. Vérifiez la liste avant de recommencer.',
			);
			return false;
		} finally {
			await refresh();
			working.current = false;
			setSaving(false);
		}
	}
	return {
		data,
		offline,
		refresh,
		saving,
		error,
		notice,
		save,
		clear: () => {
			setNotice('');
			setError('');
		},
	};
}

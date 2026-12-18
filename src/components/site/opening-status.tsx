'use client';

import { useEffect, useState } from 'react';
import { openingStatus } from '@/lib/opening-hours';

export function OpeningStatus({ initial }: { initial: string }) {
	const [status, setStatus] = useState(() => openingStatus(new Date(initial)));
	useEffect(() => {
		const update = () => setStatus(openingStatus(new Date()));
		update();
		const interval = setInterval(update, 30000);
		return () => clearInterval(interval);
	}, []);
	return (
		<span className="inline-flex items-center gap-2">
			<span
				className={
					'h-2 w-2 rounded-full ' +
					(status.open ? 'bg-green-400' : 'bg-accent')
				}
			/>
			{status.label}
		</span>
	);
}

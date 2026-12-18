'use client';

import { useEffect, useState } from 'react';
import { openingStatus, type Calendar } from '@/lib/opening-hours';

export function OpeningStatus({
	initial,
	calendar,
}: {
	initial: string;
	calendar?: Calendar;
}) {
	const [status, setStatus] = useState(() =>
		openingStatus(new Date(initial), calendar),
	);
	useEffect(() => {
		const update = () => setStatus(openingStatus(new Date(), calendar));
		update();
		const interval = setInterval(update, 30000);
		return () => clearInterval(interval);
	}, [calendar]);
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

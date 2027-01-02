'use client';

import { useLinkStatus } from 'next/link';

export function RayonLabel({ name }: { name: string }) {
	const { pending } = useLinkStatus();
	return (
		<span aria-busy={pending}>
			{name}
			{pending && (
				<span
					aria-hidden
					className="pointer-events-none absolute inset-0 rounded-md bg-accent/10 ring-2 ring-inset ring-accent"
				/>
			)}
		</span>
	);
}

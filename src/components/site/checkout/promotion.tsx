import { useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import type { Promo } from '@/lib/checkout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function Promotion({
	promo,
	setPromo,
	checking,
	setChecking,
}: {
	promo: Promo | null;
	setPromo: (promo: Promo | null) => void;
	checking: boolean;
	setChecking: (checking: boolean) => void;
}) {
	const [promoError, setPromoError] = useState('');
	async function validatePromo(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (checking) return;
		const code = new FormData(event.currentTarget).get('code');
		setChecking(true);
		setPromoError('');
		try {
			const response = await fetch('/api/promo-codes/validate', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ code }),
			});
			const data = await response.json();
			if (response.ok) setPromo(data);
			else setPromoError(data.message || 'Code promo non valable.');
		} catch {
			setPromoError('La vérification du code est indisponible.');
		} finally {
			setChecking(false);
		}
	}

	return (
		<div className="border-t pt-2">
			{promo ? (
				<div className="flex gap-3 items-center justify-between">
					<span className="break-all">Code {promo.code}</span>
					<Button
						size="sm"
						variant="outline"
						onClick={() => setPromo(null)}>
						<X /> Retirer
					</Button>
				</div>
			) : (
				<details className="group">
					<summary className="py-2.5 cursor-pointer inline-flex items-center gap-2 text-sm font-semibold list-none [&::-webkit-details-marker]:hidden">
						J’ai un code promo{' '}
						<ChevronDown
							size={16}
							aria-hidden
							className="group-open:rotate-180"
						/>
					</summary>
					<form onSubmit={validatePromo}>
						<label className="sr-only" htmlFor="promo">
							Code promo
						</label>
						<div className="mt-1 flex gap-2">
							<Input
								className="max-w-60 min-w-0 h-11"
								id="promo"
								placeholder="Code promo"
								name="code"
								required
								maxLength={64}
								disabled={checking}
							/>
							<Button
								type="submit"
								variant="outline"
								disabled={checking}>
								{checking ? 'Vérification…' : 'Appliquer'}
							</Button>
						</div>
						{promoError && (
							<p className="mt-2 text-sm text-rose-200" role="alert">
								{promoError}
							</p>
						)}
					</form>
				</details>
			)}{' '}
		</div>
	);
}

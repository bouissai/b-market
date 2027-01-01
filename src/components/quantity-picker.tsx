'use client';
import { Loader2, Minus, Plus, Trash2 } from 'lucide-react';
import {
	displayQuantity,
	isByWeight,
	unitStep,
	minimumQuantity,
	validQuantity,
} from '@/lib/quantities';
import { toast } from '@/hooks/use-toast';
import { useState } from 'react';

interface PickerProps {
	name: string;
	unit?: string;
	quantity: number;
	onChange: (q: number) => void;
	disabled?: boolean;
	busy?: boolean;
	allowRemove?: boolean;
}

/** Saisie directe en grammes pour éviter les séparateurs décimaux sur mobile. */
export function QuantityPicker({
	name,
	unit,
	quantity,
	onChange,
	disabled,
	busy,
	allowRemove,
}: PickerProps) {
	const step = unitStep(unit);
	const minimum = minimumQuantity(unit, name);
	const byWeight = isByWeight(unit);
	const factor = byWeight ? 1000 : 1;
	const [editing, setEditing] = useState(false);
	const canRemove = allowRemove && quantity <= minimum;
	const locked = Boolean(disabled || busy);
	const button =
		'min-w-10 h-10 inline-flex justify-center items-center disabled:opacity-40 hover:bg-current/10 rounded-full';
	const label = displayQuantity(quantity, unit);
	function commit(input: HTMLInputElement) {
		setEditing(false);
		const number = input.value.trim();
		const next = Number(number) / factor;
		if (!/^\d+$/.test(number) || !validQuantity(next, unit, name)) {
			toast({
				title: byWeight
					? 'Indiquez un poids de ' +
						minimum * 1000 +
						' à 99 000 g, par pas de 250 g.'
					: 'Indiquez une quantité entière de 1 à 99.',
			});
			return;
		}
		if (next !== quantity) onChange(next);
	}
	return (
		<div
			className="flex items-center rounded-full border border-current/30 w-fit shrink-0"
			role="group"
			aria-label={'Quantité de ' + name}
			aria-busy={busy}>
			<button
				type="button"
				className={button}
				aria-label={
					canRemove
						? 'Retirer ' + name + ' du panier'
						: 'Diminuer la quantité de ' + name
				}
				disabled={locked || (!canRemove && quantity <= minimum)}
				onClick={() => onChange(canRemove ? 0 : quantity - step)}>
				{canRemove ? (
					<Trash2 size={16} aria-hidden />
				) : (
					<Minus size={16} aria-hidden />
				)}
			</button>
			<div
				className="w-[82px] text-sm font-bold tabular-nums text-center"
				aria-live="polite">
				{busy ? (
					<Loader2
						size={16}
						className="mx-auto animate-spin"
						aria-label="Mise à jour"
					/>
				) : editing ? (
					<span className="inline-flex items-center gap-1">
						<input
							type="text"
							inputMode="numeric"
							maxLength={byWeight ? 5 : 2}
							autoFocus
							onFocus={e => e.currentTarget.select()}
							aria-label={
								byWeight
									? 'Poids en grammes de ' + name
									: 'Nombre d’unités de ' + name
							}
							className="h-9 text-center bg-transparent text-base w-16 border-b border-current"
							defaultValue={quantity * factor}
							disabled={locked}
							onBlur={e => commit(e.currentTarget)}
							onKeyDown={e => {
								if (e.key === 'Escape') {
									e.preventDefault();
									e.stopPropagation();
									e.currentTarget.value = String(quantity * factor);
									e.currentTarget.blur();
								}
								if (e.key === 'Enter') {
									e.preventDefault();
									e.currentTarget.blur();
								}
							}}
						/>
						{byWeight ? 'g' : ''}
					</span>
				) : (
					<button
						className="h-10 w-full whitespace-nowrap hover:underline underline-offset-4"
						type="button"
						disabled={locked}
						title={
							byWeight
								? 'Saisir le poids en grammes'
								: 'Saisir la quantité'
						}
						aria-label={'Modifier ' + name + ' · ' + label}
						onClick={() => setEditing(true)}>
						{label}
					</button>
				)}
			</div>
			<button
				type="button"
				className={button}
				aria-label={'Augmenter la quantité de ' + name}
				disabled={locked || quantity >= 99}
				onClick={() => onChange(quantity + step)}>
				<Plus size={16} aria-hidden />
			</button>
		</div>
	);
}

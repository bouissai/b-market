'use client';
import type { RecipeStepDto } from '@/types/recipe';
import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, ChefHat } from 'lucide-react';
import {
	Dialog,
	DialogContent,
	DialogTitle,
	DialogDescription,
	DialogTrigger,
} from '@/components/ui/dialog';

export default function RecipeSteps({
	steps,
	title,
}: {
	steps: RecipeStepDto[];
	title: string;
}) {
	const [position, setPosition] = useState(0);
	const [open, setOpen] = useState(false);
	const [done, setDone] = useState<string[]>([]);
	const current = steps[position];
	if (!steps.length) return null;
	function toggle(id: string, checked: boolean) {
		setDone(prev =>
			checked
				? Array.from(new Set([...prev, id]))
				: prev.filter(k => k !== id),
		);
	}
	return (
		<section id="preparation" className="scroll-mt-24">
			<div className="flex items-center flex-wrap justify-between gap-4 mb-5">
				<h2 className="text-2xl font-bold">Préparation</h2>
				<Dialog
					open={open}
					onOpenChange={v => {
						if (v) {
							const next = steps.findIndex(s => !done.includes(s.id));
							setPosition(next < 0 ? 0 : next);
						}
						setOpen(v);
					}}>
					<DialogTrigger asChild>
						<button
							type="button"
							className="shop-button outline-button print:hidden">
							<ChefHat size={20} />
							Mode cuisine
						</button>
					</DialogTrigger>
					<DialogContent className="max-w-[min(94vw,620px)] max-h-[92dvh] overflow-y-auto p-6 sm:p-9 gap-6 bg-[#191815] text-white">
						<DialogTitle className="text-base text-stone-300 pr-5">
							{title}
						</DialogTitle>
						<DialogDescription className="cook-type">
							Étape {position + 1} sur {steps.length}
						</DialogDescription>
						<div className="flex gap-1">
							{steps.map((s, i) => (
								<span
									key={s.id}
									className={
										'flex-1 rounded h-1 ' +
										(i <= position ? 'bg-accent' : 'bg-stone-600')
									}
								/>
							))}
						</div>
						<p
							className="text-xl sm:text-2xl leading-relaxed sm:leading-relaxed min-h-32"
							aria-live="polite">
							{current.heading && (
								<strong className="block leading-tight mb-3 text-accent break-words">
									{current.heading}
								</strong>
							)}
							{current.description}
						</p>
						<div className="flex justify-between items-center gap-2">
							<button
								type="button"
								className="p-3 border rounded-md disabled:opacity-40"
								aria-label="Étape précédente"
								disabled={position === 0}
								onClick={() => setPosition(position - 1)}>
								<ChevronLeft />
							</button>
							<button
								type="button"
								className="shop-button"
								onClick={() => {
									toggle(current.id, true);
									if (position === steps.length - 1) setOpen(false);
									else setPosition(position + 1);
								}}>
								{position === steps.length - 1
									? 'Terminer'
									: 'Étape suivante'}
								{position === steps.length - 1 ? (
									<Check />
								) : (
									<ChevronRight />
								)}
							</button>
						</div>
					</DialogContent>
				</Dialog>
			</div>
			<ol
				aria-label="Étapes de préparation"
				className="divide-y divide-white/15">
				{steps.map((s, i) => (
					<li
						key={s.id}
						id={'etape-' + (i + 1)}
						className="flex gap-4 items-start py-5 scroll-mt-24 break-inside-avoid">
						<button
							type="button"
							className="cook-index"
							aria-label={'Étape ' + (i + 1) + ' réalisée'}
							aria-pressed={done.includes(s.id)}
							onClick={() => toggle(s.id, !done.includes(s.id))}>
							{done.includes(s.id) ? (
								<>
									<Check size={18} className="print:hidden" />
									<span className="hidden print:block">{i + 1}</span>
								</>
							) : (
								i + 1
							)}
						</button>
						<p className="pt-1.5 leading-7 text-base md:text-lg md:leading-8 break-words min-w-0">
							{s.heading && (
								<strong className="block mb-1">{s.heading}</strong>
							)}
							{s.description}
						</p>
					</li>
				))}
			</ol>
			<div className="text-sm print:hidden text-stone-300 flex justify-between gap-3 border-t pt-4">
				<span role="status">
					{done.length === steps.length
						? 'Bon appétit !'
						: done.length + ' / ' + steps.length + ' étapes réalisées'}
				</span>
				{done.length > 0 && (
					<button className="underline" onClick={() => setDone([])}>
						Recommencer
					</button>
				)}
			</div>
		</section>
	);
}

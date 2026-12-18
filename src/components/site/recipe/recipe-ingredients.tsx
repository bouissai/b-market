'use client';
import { useState } from 'react';
import { Minus, Plus, Phone } from 'lucide-react';
import { scaleIngredient, servingsLabel } from '@/lib/kitchen';
import { BUSINESS_INFO, PHONE_LINK } from '@/lib/site-seo';
import type { RecipeIngredientDto } from '@/types/recipe';
import RecipeCartButton from './recipe-cart-button';

export default function RecipeIngredients({
	ingredients,
	servings,
}: {
	ingredients: RecipeIngredientDto[];
	servings: number;
}) {
	const [portions, setPortions] = useState(servings);
	const ratio = portions / servings;
	const [checked, setChecked] = useState<string[]>([]);
	const change = (n: number) => {
		setPortions(n);
		setChecked([]);
	};
	return (
		<section id="ingredients" className="cook-ingredients scroll-mt-24">
			<h2 className="text-2xl font-bold mb-4">Ingrédients</h2>
			<div className="flex items-center justify-between gap-2 mb-4">
				<div className="cook-stepper">
					<button
						type="button"
						className="print:hidden"
						onClick={() => change(portions - 1)}
						aria-label="Une personne de moins"
						disabled={portions <= 1}>
						<Minus size={18} />
					</button>
					<output className="font-bold min-w-28 text-center text-sm">
						{servingsLabel(portions)}
					</output>
					<button
						type="button"
						className="print:hidden"
						onClick={() => change(portions + 1)}
						aria-label="Une personne de plus"
						disabled={portions >= Math.max(30, servings)}>
						<Plus size={18} />
					</button>
				</div>
				{ratio !== 1 && (
					<button
						type="button"
						className="print:hidden underline text-sm"
						onClick={() => change(servings)}>
						Rétablir
					</button>
				)}
			</div>
			{ratio !== 1 && (
				<p className="text-sm text-stone-300 leading-relaxed mb-4">
					Quantités indicatives. Ajustez les assaisonnements et la cuisson
					à la taille des morceaux. Les étapes décrivent la recette pour{' '}
					{servingsLabel(servings)}.
				</p>
			)}
			<ul className="divide-y divide-white/15 border-t border-b border-white/15">
				{ingredients.map(i => (
					<li key={i.id}>
						<label className="grid items-start grid-cols-[auto_1fr_auto] gap-3 text-sm py-3 cursor-pointer leading-6">
							<input
								className="h-[18px] w-[18px] mt-[3px] accent-accent peer"
								type="checkbox"
								checked={checked.includes(i.id)}
								onChange={e =>
									setChecked(
										e.target.checked
											? [...checked, i.id]
											: checked.filter(id => id !== i.id),
									)
								}
							/>
							<span className="peer-checked:line-through peer-checked:text-stone-400 break-words">
								{i.name}
							</span>
							<strong className="text-right max-w-32 break-words peer-checked:text-stone-400">
								{scaleIngredient(i.displayQuantity, ratio)}
							</strong>
						</label>
					</li>
				))}
			</ul>
			<div className="print:hidden my-4 text-sm text-stone-300 flex items-center justify-between">
				<span role="status">
					{checked.length} / {ingredients.length} cochés
				</span>
				{checked.length > 0 && (
					<button
						type="button"
						className="underline py-1"
						onClick={() => setChecked([])}>
						Tout décocher
					</button>
				)}
			</div>
			<RecipeCartButton
				ingredients={ingredients}
				ratio={ratio}
				key={portions}
			/>
			<div className="mt-5 text-sm text-stone-300 print:hidden">
				<p>Un morceau à demander au boucher ?</p>
				<a className="shop-link mt-2" href={PHONE_LINK}>
					<Phone size={16} aria-hidden />
					{BUSINESS_INFO.phone}
				</a>
			</div>
		</section>
	);
}

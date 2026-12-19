'use client';
import { useState } from 'react';
import { Phone } from 'lucide-react';
import { scaleIngredient, servingsLabel } from '@/lib/kitchen';
import { BUSINESS_INFO, PHONE_LINK } from '@/lib/site-seo';
import RecipeCartButton, {
	Portions,
	useRecipeSelection,
} from './recipe-cart-button';

export default function RecipeIngredients() {
	const { portions, servings, ingredients } = useRecipeSelection();
	const ratio = portions / servings;
	const [checked, setChecked] = useState<string[]>([]);
	const [lastPortions, setLastPortions] = useState(portions);
	if (lastPortions !== portions) {
		setLastPortions(portions);
		setChecked([]);
	}
	return (
		<section id="ingredients" className="cook-ingredients scroll-mt-24">
			<h2 className="text-2xl font-bold mb-4">Ingrédients</h2>
			<div className="mb-4">
				<Portions />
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
						<label className="grid min-w-0 items-start grid-cols-[auto_1fr_auto] gap-3 text-sm py-3 cursor-pointer leading-6">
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
							<span className="min-w-0 peer-checked:line-through peer-checked:text-stone-400 break-words">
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
			<RecipeCartButton compact />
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

'use client';
import { meats } from '@/lib/kitchen';
import { Search, X } from 'lucide-react';
import { parseAsString, useQueryStates } from 'nuqs';

const query = parseAsString.withDefault('');
export function useFilters() {
	return useQueryStates(
		{
			search: query,
			viande: query,
			temps: query,
			difficulty: query,
			tab: query,
			featured: query,
			category: query,
		},
		{ shallow: true, history: 'replace' },
	);
}
export default function RecipeFilters({
	state,
	count,
	categories,
	difficulties,
}: {
	state: ReturnType<typeof useFilters>;
	count: number;
	categories: string[];
	difficulties: string[];
}) {
	const [filters, set] = state;
	const active = Object.values(filters).some(Boolean);
	return (
		<section
			id="recettes"
			className="pt-8 mb-7 scroll-mt-24 print:hidden"
			aria-label="Recherche de recettes">
			<div className="flex items-center flex-wrap justify-between gap-4">
				<h2 className="text-2xl font-bold" aria-live="polite">
					{count} recette{count === 1 ? '' : 's'}
				</h2>
				<label className="cook-search">
					<Search size={20} aria-hidden />
					<input
						type="search"
						maxLength={100}
						value={filters.search}
						aria-label="Rechercher un plat ou un ingrédient"
						placeholder="Un plat, un ingrédient…"
						onChange={e => void set({ search: e.target.value })}
					/>
				</label>
			</div>
			<div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-3">
				<div
					role="group"
					aria-label="Viande"
					className="flex gap-2 flex-wrap">
					{[['', 'Toutes'], ...Object.entries(meats)].map(
						([key, title]) => (
							<button
								type="button"
								className="cook-filter"
								key={key}
								aria-pressed={key === filters.viande}
								onClick={() => void set({ viande: key || null })}>
								{title}
							</button>
						),
					)}
				</div>
				<span className="hidden xl:block mx-2 h-6 w-px bg-white/25" />
				<select
					aria-label="Durée totale maximale"
					className="cook-filter"
					value={filters.temps}
					onChange={e => void set({ temps: e.target.value || null })}>
					<option value="">Toutes durées</option>
					<option value="30">30 min max.</option>
					<option value="45">45 min max.</option>
					<option value="60">1 h max.</option>
					<option value="90">1 h 30 max.</option>
				</select>
				<select
					aria-label="Difficulté"
					className="cook-filter"
					value={filters.difficulty}
					onChange={e => void set({ difficulty: e.target.value || null })}>
					<option value="">Tous niveaux</option>
					{difficulties.map(d => (
						<option key={d} value={d}>
							{d[0].toUpperCase() + d.slice(1)}
						</option>
					))}
				</select>
				{categories.length > 1 && (
					<select
						aria-label="Catégorie"
						className="cook-filter"
						value={filters.category}
						onChange={e =>
							void set({ category: e.target.value || null })
						}>
						<option value="">Catégories</option>
						{categories.map(c => (
							<option key={c} value={c}>
								{c.replace(/-/g, ' ')}
							</option>
						))}
					</select>
				)}
				<button
					type="button"
					className="cook-filter"
					aria-pressed={filters.tab === 'events'}
					onClick={() =>
						void set({ tab: filters.tab === 'events' ? null : 'events' })
					}>
					Repas de fête
				</button>
				<button
					type="button"
					className="cook-filter"
					aria-pressed={filters.featured === 'true'}
					onClick={() =>
						void set({
							featured: filters.featured === 'true' ? null : 'true',
						})
					}>
					Coups de cœur
				</button>
				{active && (
					<button
						type="button"
						className="inline-flex items-center gap-1 py-2 px-2 text-sm text-accent underline underline-offset-4"
						onClick={() => void set(null)}>
						<X size={15} aria-hidden />
						Réinitialiser
					</button>
				)}
			</div>
		</section>
	);
}

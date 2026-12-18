'use client';
import type { RecipeCardDto } from '@/types/recipe';
import { matchesRecipe } from '@/lib/kitchen';
import RecipeFilters, { useFilters } from './recipe-filters';
import RecipeGrid from './recipe-grid';
import { RecipeSummary } from './recipe-card';
import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { ShopImage } from '../shop-image';

export default function RecipesPageClient({
	recipes,
}: {
	recipes: RecipeCardDto[];
}) {
	const state = useFilters();
	const [filters, set] = state;
	const active = Object.values(filters).some(Boolean);
	const result = recipes.filter(r => matchesRecipe(r, filters));
	const feature = !active && result.find(r => r.featured);
	const grid = feature ? result.filter(r => r.id !== feature.id) : result;
	const categories = Array.from(new Set(recipes.map(r => r.category)));
	const difficulties = Array.from(
		new Set(recipes.map(r => r.difficulty)),
	).sort();
	return (
		<div className="shop-width pt-9 pb-16 lg:pt-14">
			<header className="flex flex-wrap gap-4 items-end justify-between mb-7">
				<h1 className="shop-heading">Les recettes du boucher</h1>
				{feature && (
					<a href="#recettes" className="shop-link">
						Toutes les recettes <ChevronDown size={18} />
					</a>
				)}
			</header>
			{feature && (
				<Link
					href={'/recipes/' + encodeURIComponent(feature.id)}
					className="cook-feature group">
					<div className="cook-feature-img">
						<ShopImage
							src={feature.image}
							alt=""
							fill
							preload
							sizes="(max-width:760px) 94vw,51vw"
							className="object-cover group-hover:scale-[1.025] transition-transform duration-500"
						/>
					</div>
					<div className="cook-feature-caption">
						<span className="cook-type">La suggestion de B Market</span>
						<h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight">
							{feature.title}
						</h2>
						<RecipeSummary recipe={feature} />
						<p className="hidden md:block leading-7 text-stone-300">
							{feature.description}
						</p>
						<span className="shop-link">
							Voir la recette <ArrowRight size={18} aria-hidden />
						</span>
					</div>
				</Link>
			)}
			<RecipeFilters
				state={state}
				count={result.length}
				categories={categories}
				difficulties={difficulties}
			/>
			{grid.length > 0 && <RecipeGrid recipes={grid} />}
			{!result.length && (
				<div className="text-center space-y-5 border-y py-16">
					<p role="status">
						{recipes.length
							? 'Aucune recette ne correspond à ces critères.'
							: 'Les recettes de la boutique seront bientôt disponibles.'}
					</p>
					{active && (
						<button
							type="button"
							className="shop-button"
							onClick={() => void set(null)}>
							Afficher toutes les recettes
						</button>
					)}
				</div>
			)}
			{filters.tab === 'events' && (
				<div className="mt-12 pt-8 border-t">
					<Link className="shop-link" href="/events#contact">
						Demander un devis pour vos invités <ArrowRight size={18} />
					</Link>
				</div>
			)}
		</div>
	);
}

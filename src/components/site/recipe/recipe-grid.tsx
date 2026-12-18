import type { RecipeCardDto } from '@/types/recipe';
import RecipeCard from './recipe-card';
export default function RecipeGrid({ recipes }: { recipes: RecipeCardDto[] }) {
	return (
		<div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-12">
			{recipes.map(r => (
				<RecipeCard key={r.id} recipe={r} />
			))}
		</div>
	);
}

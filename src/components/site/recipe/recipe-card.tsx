import { ArrowUpRight, Clock3, UsersRound } from 'lucide-react';
import { ShopImage } from '@/components/site/shop-image';
import type { RecipeCardDto } from '@/types/recipe';
import { cookingTime, meats, meatOf, servingsLabel } from '@/lib/kitchen';
import Link from 'next/link';

export function RecipeSummary({ recipe: r }: { recipe: RecipeCardDto }) {
	return (
		<div className="recipe-summary">
			<span>
				<Clock3 size={16} aria-hidden />
				{cookingTime(r.prepTime + r.cookTime)}
			</span>
			<span>
				<UsersRound size={16} aria-hidden />
				{servingsLabel(r.servings)}
			</span>
			<span className="capitalize">{r.difficulty}</span>
		</div>
	);
}
export default function RecipeCard({ recipe: r }: { recipe: RecipeCardDto }) {
	const meat = meatOf(r);
	return (
		<Link
			href={'/recipes/' + encodeURIComponent(r.id)}
			className="cook-card group">
			<div className="relative aspect-[1.42] rounded-lg overflow-hidden bg-muted">
				<ShopImage
					src={r.image}
					alt=""
					fill
					sizes="(max-width:640px) 92vw,(max-width:1024px) 45vw,30vw"
					className="object-cover transition-transform duration-500 group-hover:scale-105"
				/>
			</div>
			<div className="mt-4 flex justify-between gap-3 items-center">
				<span className="cook-type">
					{meat ? meats[meat] : r.category.replace(/-/g, ' ')}
				</span>
				<ArrowUpRight aria-hidden size={20} className="text-accent" />
			</div>
			<h3 className="mb-3 mt-1 text-xl leading-snug font-extrabold group-hover:underline decoration-1 underline-offset-4">
				{r.title}
			</h3>
			<RecipeSummary recipe={r} />
		</Link>
	);
}

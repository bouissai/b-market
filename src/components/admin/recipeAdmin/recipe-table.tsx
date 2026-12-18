'use client';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cookingTime, servingsLabel } from '@/lib/kitchen';
import { imageUrl } from '@/lib/catalogue';
import type { RecipeCardDto, RecipeDeleteDto } from '@/types/recipe';
import { Pencil, Trash, ArrowUpRight } from 'lucide-react';

type RecipeTableProps = {
	data: RecipeCardDto[];
	onEdit: (recipe: RecipeCardDto) => void;
	onDelete: (recipe: RecipeDeleteDto) => void;
};

export function RecipeTable({ data, onEdit, onDelete }: RecipeTableProps) {
	return (
		<ul className="divide-y border-y" aria-label="Fiches recettes">
			{data.map(r => (
				<li
					key={r.id}
					className="grid gap-3 items-center py-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] xl:gap-6">
					<div className="flex items-center gap-4 min-w-0">
						<div className="relative h-16 w-16 sm:w-24 rounded-md bg-muted overflow-hidden shrink-0">
							<Image
								src={imageUrl(r.image)}
								alt=""
								fill
								sizes="96px"
								className="object-cover"
							/>
						</div>
						<div className="space-y-1.5 min-w-0">
							<h2 className="text-base leading-snug font-bold break-words">
								<Link
									href={'/recipes/' + encodeURIComponent(r.id)}
									className="hover:underline">
									{r.title}{' '}
									<ArrowUpRight
										size={16}
										aria-hidden
										className="inline"
									/>
								</Link>
							</h2>
							<p className="text-sm text-stone-600 break-words">
								{cookingTime(r.prepTime + r.cookTime)} ·{' '}
								{servingsLabel(r.servings)} · {r.difficulty}
							</p>
						</div>
					</div>
					<div className="text-sm leading-6 min-w-0">
						<p
							className={
								r.availableProductCount
									? 'text-stone-800'
									: 'text-amber-900 font-bold'
							}>
							{r.availableProductCount
								? r.availableProductCount +
									' sur ' +
									r.ingredientCount +
									' ingrédients liés'
								: 'Aucun produit lié'}
						</p>
						<div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-stone-600 break-words">
							<span className="min-w-0 break-words">
								{r.category.replace(/-/g, ' ')}
								{r.cuisine && ' · ' + r.cuisine}
							</span>
							{r.featured && <Badge>En avant</Badge>}
							{r.forEvents && <Badge variant="outline">Événement</Badge>}
						</div>
					</div>
					<div className="flex gap-2 justify-between items-center">
						<Button
							variant="outline"
							onClick={() => onEdit(r)}
							aria-label={'Modifier ' + r.title}
							className="min-h-11">
							<Pencil size={16} aria-hidden />
							Modifier
						</Button>
						<Button
							variant="ghost"
							size="icon"
							className="h-11 w-11 text-red-800"
							onClick={() =>
								onDelete({ id: r.id, title: r.title, image: r.image })
							}
							aria-label={'Supprimer ' + r.title}>
							<Trash className="size-4" aria-hidden />
						</Button>
					</div>
				</li>
			))}
		</ul>
	);
}

'use client';

import { useEffect, useState } from 'react';
import { Loading } from '@/components/loading';
import { CsvImportExportPanel } from '@/components/admin/csv-import-export-panel';
import { RecipeForm } from '@/components/admin/recipeAdmin/recipe-form';
import { RecipeTable } from '@/components/admin/recipeAdmin/recipe-table';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { normalizeWords } from '@/lib/kitchen';
import { Input } from '@/components/ui/input';
import { Search, Plus, FileSpreadsheet } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRecipeStore } from '@/store/useRecipeStore';
import type { ArticleGetDto } from '@/types/article';
import type { RecipeCardDto, RecipeDetailDto } from '@/types/recipe';

export default function RecipesAdminPage() {
	const { toast } = useToast();
	const [query, setQuery] = useState('');
	const [unlinked, setUnlinked] = useState(false);
	const {
		recipes,
		isLoading,
		mode,
		selectedRecipe,
		fetchRecipes,
		fetchRecipeById,
		deleteRecipe,
		setSelectedRecipe,
	} = useRecipeStore();
	const [articles, setArticles] = useState<ArticleGetDto[]>([]);
	const [editingRecipe, setEditingRecipe] = useState<RecipeDetailDto | null>(
		null,
	);
	const [isPreparingForm, setIsPreparingForm] = useState(false);

	useEffect(() => {
		void fetchRecipes();
		void fetch('/api/article?limit=1000')
			.then(response => response.json())
			.then(data => setArticles(data.articles ?? []))
			.catch(() =>
				toast({
					title: 'Erreur',
					description: 'Impossible de charger les articles du catalogue.',
					variant: 'destructive',
				}),
			);
	}, [fetchRecipes, toast]);

	const handleCreate = () => {
		setEditingRecipe(null);
		setSelectedRecipe(null, 'new');
	};

	const handleEdit = async (recipe: RecipeCardDto) => {
		setIsPreparingForm(true);
		const detail = await fetchRecipeById(recipe.id);
		setIsPreparingForm(false);

		if (!detail) {
			toast({
				title: 'Erreur',
				description: 'Recette introuvable.',
				variant: 'destructive',
			});
			return;
		}

		setEditingRecipe(detail);
		setSelectedRecipe(detail, 'edit');
	};

	const handleDelete = async () => {
		const success = await deleteRecipe();
		if (success) {
			await fetchRecipes();
		}
		setSelectedRecipe(null, null);
	};

	if (isLoading) {
		return <Loading />;
	}

	const words = normalizeWords(query).split(' ').filter(Boolean);
	const unlinkedCount = recipes.filter(r => !r.availableProductCount).length;
	const visible = recipes.filter(r => {
		if (unlinked && r.availableProductCount) return false;
		const label = normalizeWords(
			[
				r.title,
				r.cuisine ?? '',
				r.category,
				...r.tags,
				...(r.ingredientNames ?? []),
			].join(' '),
		);
		return words.every(w => label.includes(w));
	});
	return (
		<div className="mx-auto w-full max-w-7xl min-w-0 p-4 sm:p-8 text-stone-900">
			<div className="flex flex-wrap gap-4 items-center justify-between">
				<h1 className="text-3xl font-bold tracking-tight">Recettes</h1>
				<Button className="min-h-11" onClick={handleCreate}>
					<Plus aria-hidden />
					Ajouter une recette
				</Button>
			</div>
			<div className="flex items-center gap-3 flex-wrap my-6">
				<div className="relative w-full sm:max-w-sm">
					<Search
						className="absolute top-3 left-3 text-stone-500 size-5"
						aria-hidden
					/>
					<Input
						type="search"
						aria-label="Rechercher une recette"
						maxLength={100}
						value={query}
						onChange={event => setQuery(event.target.value)}
						className="h-11 bg-white pl-10"
						placeholder="Nom, ingrédient, type de cuisine…"
					/>
				</div>
				<Button
					variant={unlinked ? 'default' : 'outline'}
					aria-pressed={unlinked}
					className="min-h-11 whitespace-normal"
					onClick={() => setUnlinked(!unlinked)}>
					Sans produit lié ({unlinkedCount})
				</Button>
				<details className="group relative sm:ml-auto">
					<summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium underline underline-offset-4">
						<FileSpreadsheet className="size-4" aria-hidden />
						Fichiers CSV
					</summary>
					<div className="mt-1 p-3 rounded-lg bg-white border shadow-sm sm:absolute sm:right-0 sm:z-10 sm:w-max">
						<CsvImportExportPanel
							title="Import CSV des recettes"
							description="Les ingrédients et les étapes sont regroupés par recette dans les colonnes JSON."
							endpoint="/api/admin/csv/recipes"
							onImported={() => fetchRecipes()}
						/>
					</div>
				</details>
			</div>
			<p className="mb-3 text-sm text-stone-600" role="status">
				{isPreparingForm
					? 'Chargement de la recette…'
					: visible.length +
						(visible.length > 1 ? ' recettes' : ' recette') +
						' sur ' +
						recipes.length}
			</p>
			{visible.length ? (
				<RecipeTable
					data={visible}
					onEdit={handleEdit}
					onDelete={recipe => setSelectedRecipe(recipe, 'delete')}
				/>
			) : (
				<div className="py-10 border-t text-center space-y-4">
					<p>
						{recipes.length
							? 'Aucune recette ne correspond.'
							: 'Aucune recette enregistrée.'}
					</p>
					{(query || unlinked) && (
						<Button
							variant="outline"
							onClick={() => {
								setQuery('');
								setUnlinked(false);
							}}>
							Réinitialiser la recherche
						</Button>
					)}
				</div>
			)}

			{(mode === 'new' || mode === 'edit') && (
				<RecipeForm
					recipe={mode === 'edit' ? editingRecipe : null}
					articles={articles}
				/>
			)}

			<AlertDialog
				open={mode === 'delete' && selectedRecipe !== null}
				onOpenChange={() => setSelectedRecipe(null, null)}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Supprimer cette recette ?</AlertDialogTitle>
						<AlertDialogDescription>
							Cette action supprimera définitivement la recette, ses
							ingrédients et ses étapes. Elle ne peut pas être annulée.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Annuler</AlertDialogCancel>
						<AlertDialogAction onClick={handleDelete}>
							Supprimer
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}

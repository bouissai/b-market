import { pageMetadata } from '@/lib/site-seo';
import { Suspense } from 'react';
import RecipesPageClient from '@/components/site/recipe/recipes-page-client';
import { getRecipes } from '@/services/recipeService';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata(
	'/recipes',
	'Recettes de viande et conseils de cuisson',
	'Inspirez-vous des recettes de B Market à Fontaine. Ingrédients, quantités, étapes de préparation et temps de cuisson pour vos repas du quotidien et vos fêtes.',
);

export default async function RecipesPage() {
	const { recipes } = await getRecipes();

	return (
		<Suspense
			fallback={
				<div className="container mx-auto px-4 py-12 text-sm text-muted-foreground">
					Chargement des recettes...
				</div>
			}>
			<RecipesPageClient recipes={recipes} />
		</Suspense>
	);
}

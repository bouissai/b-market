import { pageMetadata, SITE_URL, breadcrumbs } from '@/lib/site-seo';
import { Suspense } from 'react';
import { StructuredData } from '@/components/site/structured-data';
import RecipesPageClient from '@/components/site/recipe/recipes-page-client';
import { getRecipes } from '@/services/recipeService';

export const metadata = pageMetadata(
	'/recipes',
	'Recettes de viande halal · Boucherie Bouissa à Fontaine',
	'Kefta de bœuf, tajines, poulet rôti et veau. Choisissez une recette de la boucherie Bouissa, adaptez les portions et suivez la préparation étape par étape.',
);
export default async function RecipesPage() {
	const { recipes } = await getRecipes();
	const list = {
		'@context': 'https://schema.org',
		'@type': 'ItemList',
		name: 'Les recettes du boucher',
		numberOfItems: recipes.length,
		itemListElement: recipes.map((r, i) => ({
			'@type': 'ListItem',
			position: i + 1,
			url: SITE_URL + '/recipes/' + encodeURIComponent(r.id),
		})),
	};
	return (
		<>
			<StructuredData
				data={breadcrumbs([{ name: 'Recettes', path: '/recipes' }])}
			/>
			<StructuredData data={list} />
			<Suspense
				fallback={
					<p className="shop-width py-12">Chargement des recettes…</p>
				}>
				<RecipesPageClient recipes={recipes} />
			</Suspense>
		</>
	);
}

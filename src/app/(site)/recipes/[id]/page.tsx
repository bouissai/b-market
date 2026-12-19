import type { Metadata } from 'next';
import { cache } from 'react';
import { imageUrl } from '@/lib/catalogue';
import { pageMetadata, SITE_URL } from '@/lib/site-seo';
import { StructuredData } from '@/components/site/structured-data';
import { ShopImage } from '@/components/site/shop-image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import RecipeCartButton, {
	RecipeSelection,
} from '@/components/site/recipe/recipe-cart-button';
import RecipeActions from '@/components/site/recipe/recipe-actions';
import { cookingTime, meatOf, meats } from '@/lib/kitchen';
import { breadcrumbs, localBusiness } from '@/lib/site-seo';
import RecipeIngredients from '@/components/site/recipe/recipe-ingredients';
import RecipeNutrition from '@/components/site/recipe/recipe-nutrition';
import RelatedRecipes from '@/components/site/recipe/related-recipes';
import RecipeSteps from '@/components/site/recipe/recipe-steps';
import { getRecipeById, getRelatedRecipes } from '@/services/recipeService';
import { ArrowLeft, ChevronDown } from 'lucide-react';

export const dynamic = 'force-dynamic';
const readRecipe = cache(getRecipeById);

type Props = {
	params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { id } = await params;
	const recipe = await readRecipe(id);

	if (!recipe) notFound();
	return pageMetadata(
		'/recipes/' + encodeURIComponent(id),
		recipe.title,
		recipe.description.slice(0, 160),
		imageUrl(recipe.image) === '/images/no-img.png'
			? undefined
			: recipe.image,
	);
}

export default async function RecipeDetailPage({ params }: Props) {
	const { id } = await params;
	const recipe = await readRecipe(id);

	if (!recipe) {
		notFound();
	}

	const relatedRecipes = await getRelatedRecipes(recipe.id);
	const photo = imageUrl(recipe.image);
	const url = SITE_URL + '/recipes/' + encodeURIComponent(id);
	const meat = meatOf(recipe);
	const schema = {
		'@context': 'https://schema.org',
		'@type': 'Recipe',
		'@id': url + '#recette',
		url,
		mainEntityOfPage: url,
		inLanguage: 'fr-FR',
		author: {
			'@type': 'Organization',
			'@id': localBusiness['@id'],
			name: 'B Market · Boucherie Bouissa',
			url: SITE_URL,
		},
		datePublished: recipe.createdAt,
		dateModified: recipe.updatedAt,
		keywords: recipe.tags.join(', '),
		name: recipe.title,
		description: recipe.description,
		image:
			photo === '/images/no-img.png'
				? undefined
				: new URL(photo, SITE_URL).href,
		recipeCategory: recipe.category.replace(/-/g, ' '),
		recipeCuisine: recipe.cuisine || undefined,
		prepTime: 'PT' + recipe.prepTime + 'M',
		cookTime: 'PT' + recipe.cookTime + 'M',
		totalTime: 'PT' + (recipe.prepTime + recipe.cookTime) + 'M',
		recipeYield: String(recipe.servings),
		nutrition:
			recipe.nutritionPerServing && recipe.nutrition?.calories
				? {
						'@type': 'NutritionInformation',
						calories: recipe.nutrition.calories + ' kcal',
						servingSize: '1 portion',
					}
				: undefined,
		recipeIngredient: recipe.ingredients.map(i =>
			[i.displayQuantity, i.name].join(' '),
		),
		recipeInstructions: recipe.steps.map(({ heading, description }, i) => ({
			name: heading || undefined,
			position: i + 1,
			url: url + '#etape-' + (i + 1),
			'@type': 'HowToStep',
			text: description,
		})),
	};

	return (
		<article className="shop-width pt-4 md:pt-7 pb-16 print:py-0">
			<StructuredData data={schema} />
			<StructuredData
				data={breadcrumbs([
					{ name: 'Recettes', path: '/recipes' },
					{
						name: recipe.title,
						path: '/recipes/' + encodeURIComponent(id),
					},
				])}
			/>
			<Link className="shop-link mb-4 md:mb-6 print:hidden" href="/recipes">
				<ArrowLeft size={18} aria-hidden />
				Toutes les recettes
			</Link>
			<RecipeSelection
				key={recipe.id}
				servings={recipe.servings}
				ingredients={recipe.ingredients}>
				<header className="cook-intro">
					<div className="cook-photo max-[760px]:max-h-[25svh] max-[760px]:w-full">
						<ShopImage
							src={photo}
							alt={recipe.title}
							fill
							preload
							sizes="(max-width:760px) 92vw,45vw"
							className="object-cover"
						/>
					</div>
					<div className="space-y-4 md:space-y-5 self-center min-w-0">
						<p className="cook-type">
							{meat ? meats[meat] + ' · ' : ''}
							{recipe.cuisine && 'Cuisine ' + recipe.cuisine + ' · '}
							Niveau {recipe.difficulty}
						</p>
						<h1 className="shop-heading break-words">{recipe.title}</h1>
						<RecipeCartButton />
						<p className="text-stone-300 leading-relaxed md:text-lg">
							{recipe.description}
						</p>
						<dl className="cook-timing">
							{[
								['Préparation', recipe.prepTime],
								['Cuisson', recipe.cookTime],
								['Au total', recipe.prepTime + recipe.cookTime],
							].map(([label, time]) => (
								<div key={label}>
									<dt>{label}</dt>
									<dd>{cookingTime(Number(time))}</dd>
								</div>
							))}
						</dl>
						<RecipeActions title={recipe.title} />
					</div>
				</header>
				<nav
					aria-label="Dans cette recette"
					className="flex items-center flex-wrap gap-x-6 gap-y-3 pb-5 border-b border-white/15 mb-8 print:hidden">
					<a href="#ingredients" className="shop-link">
						Ingrédients <ChevronDown size={16} />
					</a>
					<a href="#preparation" className="shop-link">
						Préparation <ChevronDown size={16} />
					</a>
				</nav>
				<div className="cook-body">
					<RecipeIngredients />
					<div className="min-w-0 space-y-12">
						<RecipeSteps
							key={recipe.id}
							title={recipe.title}
							steps={recipe.steps}
						/>
						{recipe.nutritionPerServing && recipe.nutrition && (
							<section>
								<h2 className="text-xl font-bold mb-4">
									Valeurs nutritionnelles indicatives
								</h2>
								<RecipeNutrition nutrition={recipe.nutrition} />
							</section>
						)}
					</div>
				</div>
			</RecipeSelection>
			{relatedRecipes.length > 0 && (
				<section className="mt-14 pt-10 border-t print:hidden">
					<h2 className="shop-heading mb-8">D’autres idées de repas</h2>
					<RelatedRecipes recipes={relatedRecipes} />
				</section>
			)}
		</article>
	);
}

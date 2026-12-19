import { getRecipesForArticle } from '@/services/recipeService';
import RecipeGrid from '@/components/site/recipe/recipe-grid';
import { breadcrumbs } from '@/lib/site-seo';
import { isByWeight } from '@/lib/quantities';
import { ProductImage, Price } from '@/components/site/products/products';
import { AddToCart } from '@/components/site/products/product-card';
import { StructuredData } from '@/components/site/structured-data';
import { categoryHref, imageUrl, productHref } from '@/lib/catalogue';
import { prisma } from '@/lib/prisma';
import {
	BUSINESS_INFO,
	pageMetadata,
	PHONE_LINK,
	SITE_URL,
} from '@/lib/site-seo';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';

type Props = { params: Promise<{ id: string }> };
const getProduct = cache(async (id: string) => {
	const item = await prisma.article.findUnique({
		where: { id },
		include: { category: { select: { name: true, image: true } } },
	});
	if (!item) notFound();
	const { category, name, unit, price, description, image, categoryId } = item;
	return {
		article: {
			id,
			name,
			unit,
			price,
			description: description || '',
			image: imageUrl(image),
			categoryId,
			categoryName: category.name,
		},
		fallback: category.image,
	};
});

export async function generateMetadata({ params }: Props) {
	const { article: a } = await getProduct((await params).id);
	return pageMetadata(
		productHref(a.id),
		a.name + ' à Fontaine',
		a.name +
			' chez B Market, boucherie Bouissa à Fontaine près de Grenoble. ' +
			(isByWeight(a.unit)
				? 'Prix indicatif au kilo et découpe dès 250 g.'
				: 'Prix indicatif et conseils du boucher.') +
			' Retrait en boutique.',
		a.image === '/images/no-img.png' ? undefined : a.image,
	);
}

export default async function ProductDetail({ params }: Props) {
	const { article: a, fallback } = await getProduct((await params).id);
	const url = SITE_URL + productHref(a.id);
	const recipes = await getRecipesForArticle(a.id);
	return (
		<article className="shop-width py-5 md:py-12">
			<StructuredData
				data={breadcrumbs([
					{ name: 'Nos produits', path: '/products' },
					{ name: a.categoryName, path: categoryHref(a.categoryName) },
					{ name: a.name, path: productHref(a.id) },
				])}
			/>
			{/* Les tarifs sont des estimations. Une offre chiffrée donnerait
			    aux moteurs de recherche un prix de vente potentiellement périmé. */}
			<StructuredData
				data={{
					'@context': 'https://schema.org',
					'@type': 'ItemPage',
					name: a.name,
					keywords: a.categoryName,
					url,
					inLanguage: 'fr-FR',
					publisher: { '@id': SITE_URL + '/#boutique' },
					image:
						a.image === '/images/no-img.png'
							? undefined
							: new URL(a.image, SITE_URL).href,
					mainEntity: {
						'@type': 'Thing',
						name: a.name,
						description: a.description || undefined,
					},
				}}
			/>
			<Link
				className="shop-link mb-4 md:mb-7"
				href={categoryHref(a.categoryName)}>
				<ArrowLeft size={18} />
				Rayon {a.categoryName}
			</Link>
			<div className="grid md:grid-cols-2 gap-5 md:gap-10 lg:gap-16">
				<ProductImage preload article={a} fallback={fallback} />
				<div className="min-w-0 space-y-4 md:space-y-6 self-center">
					<h1 className="shop-heading break-words">{a.name}</h1>
					<div className="flex flex-wrap gap-3 items-center justify-between lg:justify-start lg:gap-8">
						<Price article={a} />
						<AddToCart article={a} />
					</div>
					{a.description && (
						<p className="whitespace-pre-line leading-relaxed break-words">
							{a.description}
						</p>
					)}
					<p className="text-sm leading-relaxed text-muted-foreground">
						Le prix varie selon les saisons et les arrivages.{' '}
						{isByWeight(a.unit)
							? 'Indiquez le poids souhaité. La découpe peut varier. Le montant dépend du poids net et du prix au kilo affiché en boutique le jour du retrait.'
							: 'Le tarif affiché en boutique le jour du retrait s’applique.'}{' '}
						Pour connaître le prix du jour, l’origine, la composition et
						les allergènes du lot, appelez le{' '}
						<a className="underline" href={PHONE_LINK}>
							{BUSINESS_INFO.phone}
						</a>
						.
					</p>
					<p className="text-sm text-muted-foreground">
						Réservation en ligne après accord de la boutique, sans
						obligation d’achat.{' '}
						<Link href="/faq#retrait" className="underline">
							Comment réserver ?
						</Link>
					</p>
				</div>
			</div>
			{recipes.length > 0 && (
				<section className="mt-14 pt-10 border-t border-white/15 print:hidden">
					<h2 className="shop-heading mb-8">Cuisiner ce produit</h2>
					<RecipeGrid recipes={recipes} />
				</section>
			)}
		</article>
	);
}

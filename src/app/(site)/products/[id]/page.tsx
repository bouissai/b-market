import { getRecipesForArticle } from '@/services/recipeService';
import RecipeGrid from '@/components/site/recipe/recipe-grid';
import { displayQuantity, isByWeight, minimumQuantity } from '@/lib/quantities';
import { originNotice, rayonName } from '@/lib/rayons';
import { hasShopPrice, DATED_PRICE } from '@/lib/shop-prices';
import { ProductGuidance } from '@/components/site/products/product-guidance';
import { ProductImage, Price } from '@/components/site/products/products';
import { AddToCart } from '@/components/site/products/product-card';
import { StructuredData } from '@/components/site/structured-data';
import {
	categoryHref,
	imageUrl,
	isPhotoPending,
	productHref,
} from '@/lib/catalogue';
import { prisma } from '@/lib/prisma';
import { breadcrumbs, pageMetadata, SITE_URL } from '@/lib/site-seo';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';

type Props = { params: Promise<{ id: string }> };
const getProduct = cache(async (id: string) => {
	const item = await prisma.article.findUnique({
		where: { id, archivedAt: null },
		include: { category: { select: { name: true } } },
	});
	if (!item) notFound();
	const { category, name, unit, price, description, image, categoryId } = item;
	return {
		id,
		name,
		unit,
		price,
		description: description || '',
		image: imageUrl(image),
		categoryId,
		categoryName: category.name,
	};
});

export async function generateMetadata({ params }: Props) {
	const a = await getProduct((await params).id);
	return pageMetadata(
		productHref(a.id),
		a.name + ' à Fontaine',
		a.name +
			' chez B Market, boucherie Bouissa à Fontaine près de Grenoble. ' +
			(hasShopPrice(a)
				? DATED_PRICE
				: isByWeight(a.unit)
					? 'Prix indicatif au kilo. Réservation dès ' +
						displayQuantity(minimumQuantity(a.unit, a.name), a.unit) +
						'.'
					: a.unit === '100g'
						? 'Prix indicatif pour 100 g et au kilo.'
						: 'Prix indicatif et conseils du boucher.') +
			' Retrait en boutique.',
		isPhotoPending(a.image) ? '/images/logo_bmarket.png' : a.image,
	);
}

export default async function ProductDetail({ params }: Props) {
	const a = await getProduct((await params).id);
	const url = SITE_URL + productHref(a.id);
	const recipes = await getRecipesForArticle(a.id);
	const origin = originNotice(a.categoryName);
	return (
		<article className="shop-width py-5 md:py-12">
			<StructuredData
				data={breadcrumbs([
					{ name: 'Nos produits', path: '/products' },
					{
						name: rayonName(a.categoryName),
						path: categoryHref(a.categoryName),
					},
					{ name: a.name, path: productHref(a.id) },
				])}
			/>
			{/* Le tarif peut évoluer entre la réservation et la pesée. */}
			<StructuredData
				data={{
					'@context': 'https://schema.org',
					'@type': 'ItemPage',
					name: a.name,
					keywords: a.categoryName,
					url,
					inLanguage: 'fr-FR',
					publisher: { '@id': SITE_URL + '/#boutique' },
					image: isPhotoPending(a.image)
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
				Rayon {rayonName(a.categoryName)}
			</Link>
			<div className="grid md:grid-cols-2 gap-4 md:gap-10 lg:gap-16">
				<ProductImage preload article={a} />
				<div className="min-w-0 space-y-3 md:space-y-6 self-center">
					<h1 className="shop-heading break-words">{a.name}</h1>
					{origin && (
						<p className="text-sm font-semibold text-accent">{origin}</p>
					)}
					<div className="flex flex-wrap gap-3 items-center justify-between lg:justify-start lg:gap-8">
						<Price article={a} />
						<AddToCart article={a} />
					</div>
					{a.description && (
						<p className="whitespace-pre-line leading-relaxed break-words">
							{a.description}
						</p>
					)}
					<ProductGuidance article={a} />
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

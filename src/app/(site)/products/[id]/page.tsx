import { getRecipesForArticle } from '@/services/recipeService';
import RecipeGrid from '@/components/site/recipe/recipe-grid';
import { breadcrumbs } from '@/lib/site-seo';
import { formatPrice } from '@/lib/reservation';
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
		[
			a.name,
			'à',
			formatPrice(a.price),
			'TTC',
			isByWeight(a.unit)
				? 'le kilo, dès 250 g.'
				: a.unit === 'pièce'
					? 'la pièce.'
					: 'pour ' + a.unit + '.',
			'Réservez chez B Market, boucherie Bouissa à Fontaine près de Grenoble. Retrait en boutique.',
		].join(' '),
		a.image === '/images/no-img.png' ? undefined : a.image,
	);
}

export default async function ProductDetail({ params }: Props) {
	const { article: a, fallback } = await getProduct((await params).id);
	const url = SITE_URL + productHref(a.id);
	const recipes = await getRecipesForArticle(a.id);
	return (
		<article className="shop-width py-12 md:py-16">
			<StructuredData
				data={breadcrumbs([
					{ name: 'Nos produits', path: '/products' },
					{ name: a.categoryName, path: categoryHref(a.categoryName) },
					{ name: a.name, path: productHref(a.id) },
				])}
			/>
			<StructuredData
				data={{
					'@context': 'https://schema.org',
					'@type': 'Product',
					name: a.name,
					category: a.categoryName,
					url,
					description: a.description || undefined,
					image:
						a.image === '/images/no-img.png'
							? undefined
							: new URL(a.image, SITE_URL).href,
					offers: {
						'@type': 'Offer',
						url,
						price: a.price,
						priceCurrency: 'EUR',
						availability: 'https://schema.org/InStoreOnly',
						seller: { '@id': SITE_URL + '/#boutique' },
						priceSpecification: {
							'@type': 'UnitPriceSpecification',
							priceCurrency: 'EUR',
							price: a.price,
							valueAddedTaxIncluded: true,
							referenceQuantity: {
								'@type': 'QuantitativeValue',
								value: 1,
								unitText: a.unit,
							},
						},
					},
				}}
			/>
			<Link className="shop-link mb-7" href={categoryHref(a.categoryName)}>
				<ArrowLeft size={18} />
				Rayon {a.categoryName}
			</Link>
			<div className="grid md:grid-cols-2 gap-10 lg:gap-16">
				<ProductImage preload article={a} fallback={fallback} />
				<div className="space-y-6 self-center">
					<h1 className="shop-heading">{a.name}</h1>
					<Price article={a} />
					{a.description && (
						<p className="whitespace-pre-line leading-relaxed break-words">
							{a.description}
						</p>
					)}
					<p className="text-sm leading-relaxed text-muted-foreground">
						Prix TTC. Le lot, le poids et le prix définitif sont vérifiés
						en boutique. Pour connaître l’origine, la composition et les
						allergènes du lot disponible, appelez le{' '}
						<a className="underline" href={PHONE_LINK}>
							{BUSINESS_INFO.phone}
						</a>
						.
					</p>
					<AddToCart article={a} />
					<p className="text-sm text-muted-foreground">
						Réservation sans engagement. Achat et retrait en boutique
						uniquement.{' '}
						<Link href="/cgv" className="underline">
							Conditions de retrait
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

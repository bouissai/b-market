import { cache } from 'react';
import { StructuredData } from '@/components/site/structured-data';
import { rayon, rayonName } from '@/lib/rayons';
import { normalizeWords } from '@/lib/kitchen';
import { priceNotice } from '@/lib/shop-prices';
import { ProductCard } from '@/components/site/products/products';
import {
	catalogueParams,
	categoryHref,
	imageUrl,
	productSearchText,
	productHref,
} from '@/lib/catalogue';
import { prisma } from '@/lib/prisma';
import {
	BUSINESS_INFO,
	pageMetadata,
	PHONE_LINK,
	breadcrumbs,
	SITE_URL,
} from '@/lib/site-seo';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Prisma } from '@prisma/client';
import type { Metadata } from 'next';

type Props = {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const perPage = 12;
const getCategories = cache(async () =>
	prisma.category
		.findMany({
			where: { articles: { some: { archivedAt: null } } },
			orderBy: { name: 'asc' },
			select: { id: true, name: true, image: true },
		})
		.catch(() => null),
);

export async function generateMetadata({
	searchParams,
}: Props): Promise<Metadata> {
	const { category, page, q } = catalogueParams(await searchParams);
	const selected = category
		? (await getCategories())?.find(c => c.name === category)
		: undefined;
	const info = rayon(category);
	const photo = imageUrl(selected?.image);
	const subject = category
		? info?.title || rayonName(category) + ' à Fontaine'
		: 'Boucherie halal à Fontaine · Viandes et épices';
	const meta = pageMetadata(
		categoryHref(category, page),
		subject + (page > 1 ? ' – page ' + page : ''),
		'Retrouvez ' +
			(category
				? 'le rayon ' + rayonName(category)
				: 'les viandes et les épices') +
			' de la boucherie Bouissa à Fontaine, près de Grenoble. Prix TTC et retrait chez B Market.',
		photo === '/images/no-img.png' ? undefined : photo,
	);
	return q ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default async function ProductsPage({ searchParams }: Props) {
	const { q, category, page } = catalogueParams(await searchParams);
	const categories = await getCategories();
	if (!categories)
		return (
			<div className="shop-width py-20">
				<h1 className="shop-heading">Nos produits</h1>
				<p className="mt-4">
					Le catalogue est momentanément indisponible. Appelez la boutique
					au{' '}
					<a href={PHONE_LINK} className="underline">
						{BUSINESS_INFO.phone}
					</a>
					.
				</p>
			</div>
		);
	const selected = categories.find(c => c.name === category);
	if (category && !selected) notFound();
	const where: Prisma.ArticleWhereInput = {
		categoryId: selected?.id,
		archivedAt: null,
	};
	const info = rayon(category);
	if (q) {
		// La recherche ne dépend ni de la casse ni des accents du clavier.
		const terms = normalizeWords(q).split(' ').filter(Boolean);
		const names = await prisma.article.findMany({
			where,
			select: { id: true, name: true, category: { select: { name: true } } },
		});
		where.id = {
			in: names
				.filter(a => {
					const fullName = normalizeWords(
						productSearchText(a.name, a.category.name),
					);
					return (
						terms.length && terms.every(word => fullName.includes(word))
					);
				})
				.map(a => a.id),
		};
	}
	const [articles, total] = await Promise.all([
		prisma.article.findMany({
			where,
			orderBy: { name: 'asc' },
			skip: (page - 1) * perPage,
			take: perPage,
			select: {
				id: true,
				name: true,
				price: true,
				unit: true,
				categoryId: true,
				image: true,
				description: true,
			},
		}),
		prisma.article.count({ where }),
	]);
	const pages = Math.ceil(total / perPage);
	if (page > 1 && page > pages) notFound();
	return (
		<section className="shop-width pt-6 sm:pt-12 pb-20">
			{!q && (
				<StructuredData
					data={breadcrumbs([
						{ name: 'Nos produits', path: '/products' },
						...(selected
							? [
									{
										name: rayonName(category),
										path: categoryHref(category),
									},
								]
							: []),
					])}
				/>
			)}
			{!q && (
				<StructuredData
					data={{
						'@context': 'https://schema.org',
						'@type': 'ItemList',
						name: info?.title || 'Produits de B Market',
						numberOfItems: total,
						itemListElement: articles.map((a, i) => ({
							'@type': 'ListItem',
							position: (page - 1) * perPage + i + 1,
							url: SITE_URL + productHref(a.id),
						})),
					}}
				/>
			)}
			<div className="flex flex-wrap items-center justify-between gap-5">
				<h1 className="shop-heading">
					{rayonName(category) || 'Nos produits'}
				</h1>
				<form
					action="/products"
					role="search"
					className="flex border rounded-md w-full sm:max-w-sm focus-within:border-accent">
					{category && (
						<input type="hidden" name="category" value={category} />
					)}
					<input
						key={q}
						type="search"
						aria-label="Rechercher un produit ou un rayon"
						name="q"
						maxLength={80}
						defaultValue={q}
						placeholder="Un produit, un rayon…"
						className="bg-transparent px-4 py-3 flex-1 min-w-0"
					/>
					<button
						type="submit"
						className="px-4 text-accent"
						aria-label="Rechercher">
						<Search size={20} />
					</button>
				</form>
			</div>
			{info && (
				<div className="mt-5 max-w-3xl space-y-3">
					<p className="leading-relaxed">{info.intro}</p>
					<Link className="shop-link" href={info.href}>
						{info.recipe} →
					</Link>
				</div>
			)}
			<p className="mt-4 text-sm sm:text-base text-muted-foreground max-w-3xl">
				<strong className="block text-foreground">
					{priceNotice(articles)}
				</strong>
				Le tarif du jour et la pesée en boutique déterminent le total.{' '}
				{category !== 'Épices' &&
					'Au kilo, choisissez par tranches de 250 g. '}
				<Link className="underline" href="/faq#retrait">
					Qui peut réserver en ligne ?
				</Link>
			</p>
			<nav
				aria-label="Rayons"
				className="flex flex-wrap items-center gap-2 my-5 sm:my-8">
				{['', ...categories.map(c => c.name)].map(name => (
					<Link
						key={name}
						href={categoryHref(name, 1, q)}
						aria-current={name === category ? 'page' : undefined}
						className={
							'rounded-md text-sm font-bold px-3 py-2.5 sm:px-4 sm:py-3 ' +
							(name === category
								? 'bg-accent text-accent-foreground'
								: 'bg-secondary hover:text-accent')
						}>
						{rayonName(name) || 'Tout voir'}
					</Link>
				))}
			</nav>
			{q && (
				<div className="mb-6">
					{total} résultat{total !== 1 ? 's' : ''} pour « {q} »{' '}
					<Link className="shop-link ml-3" href={categoryHref(category)}>
						Effacer la recherche
					</Link>
				</div>
			)}
			{!total && (
				<p className="text-muted-foreground mb-10">
					Aucun produit trouvé.{' '}
					<Link className="underline" href="/contact">
						Demandez conseil à la boutique
					</Link>
					.
				</p>
			)}
			<div className="grid gap-x-6 sm:gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
				{articles.map((item, index) => {
					const group = categories.find(c => c.id === item.categoryId);
					return (
						<ProductCard
							preload={index === 0}
							key={item.id}
							article={{
								...item,
								description: item.description ?? '',
								categoryName: group?.name ?? '',
							}}
						/>
					);
				})}
			</div>
			{pages > 1 && (
				<nav
					aria-label="Pages du catalogue"
					className="mt-12 flex justify-center items-center gap-6">
					{page > 1 && (
						<Link
							className="shop-link"
							rel="prev"
							href={categoryHref(category, page - 1, q)}>
							Précédente
						</Link>
					)}
					<span>
						{page} / {pages}
					</span>
					{page < pages && (
						<Link
							className="shop-link"
							rel="next"
							href={categoryHref(category, page + 1, q)}>
							Suivante
						</Link>
					)}
				</nav>
			)}
		</section>
	);
}

import { ProductCard } from '@/components/site/products/products';
import { catalogueParams, categoryHref } from '@/lib/catalogue';
import { prisma } from '@/lib/prisma';
import { BUSINESS_INFO, pageMetadata, PHONE_LINK } from '@/lib/site-seo';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Prisma } from '@prisma/client';
import type { Metadata } from 'next';

type Props = {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const perPage = 12;

export async function generateMetadata({
	searchParams,
}: Props): Promise<Metadata> {
	const { category, page, q } = catalogueParams(await searchParams);
	const subject = category
		? category + ' à Fontaine'
		: 'Nos produits de boucherie halal à Fontaine';
	const meta = pageMetadata(
		categoryHref(category, page),
		subject + (page > 1 ? ' – page ' + page : ''),
		'Consultez les prix TTC ' +
			(category ? 'du rayon ' + category : 'des viandes et de l’épicerie') +
			' chez B Market, près de Grenoble. Réservation gratuite et retrait en boutique.',
	);
	return q ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default async function ProductsPage({ searchParams }: Props) {
	const { q, category, page } = catalogueParams(await searchParams);
	const categories = await prisma.category
		.findMany({
			where: { articles: { some: {} } },
			orderBy: { name: 'asc' },
			select: { id: true, name: true, image: true },
		})
		.catch(() => null);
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
	const where: Prisma.ArticleWhereInput = { categoryId: selected?.id };
	if (q) {
		const words = Array.from(
			new Set([q, q.replace(/œ/gi, 'oe'), q.replace(/oe/gi, 'œ')]),
		);
		where.OR = words.map(word => ({
			name: {
				contains: word.replace(/[\\_%]/g, '\\$&'),
				mode: 'insensitive',
			},
		}));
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
		<section className="shop-width pt-12 pb-20">
			<div className="flex flex-wrap items-center justify-between gap-5">
				<h1 className="shop-heading">{selected?.name || 'Nos produits'}</h1>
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
						aria-label="Rechercher un produit"
						name="q"
						maxLength={80}
						defaultValue={q}
						placeholder="Rechercher un produit"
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
			<p className="mt-5 text-muted-foreground max-w-3xl">
				Prix TTC, selon le poids réel en boutique. Vérifiez l’origine et les
				allergènes avant achat.{' '}
				<Link className="underline" href="/faq#produits">
					En savoir plus
				</Link>
			</p>
			<nav
				aria-label="Rayons"
				className="flex flex-wrap items-center gap-2 my-8">
				{['', ...categories.map(c => c.name)].map(name => (
					<Link
						key={name}
						href={categoryHref(name, 1, q)}
						aria-current={name === category ? 'page' : undefined}
						className={
							'rounded-md text-sm font-bold px-4 py-3 ' +
							(name === category
								? 'bg-accent text-accent-foreground'
								: 'bg-secondary hover:text-accent')
						}>
						{name.replace(/boeuf/i, 'Bœuf') || 'Tout voir'}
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
			<div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
				{articles.map(item => {
					const group = categories.find(c => c.id === item.categoryId);
					return (
						<ProductCard
							key={item.id}
							article={{
								...item,
								description: item.description ?? '',
								categoryName: group?.name ?? '',
							}}
							fallback={group?.image}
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

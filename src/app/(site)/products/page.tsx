import { cache } from 'react';
import { StructuredData } from '@/components/site/structured-data';
import { originNotice, rayon, rayonName } from '@/lib/rayons';
import { normalizeWords } from '@/lib/kitchen';
import { isByWeight } from '@/lib/quantities';
import { priceNotice, ROAST_PRICE_CENTS } from '@/lib/shop-prices';
import { parisClock } from '@/lib/opening-hours';
import { formatPrice } from '@/lib/reservation';
import { PriceMark } from '@/components/site/price-mark';
import { RayonLabel } from '@/components/site/products/rayon-label';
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
import { ChevronRight, Drumstick, Info, Search } from 'lucide-react';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from '@/components/ui/dialog';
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
	const terms = normalizeWords(q).split(' ').filter(Boolean);
	// La fournée a ses propres réservations et ne passe jamais par le panier.
	const showRoast =
		(!category || category === 'Volaille') &&
		(q
			? terms.length > 0 &&
				terms.every(t => 'poulet roti rotisserie volaille'.includes(t))
			: category === 'Volaille');
	if (q) {
		// La recherche ne dépend ni de la casse ni des accents du clavier.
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
	const [articles, total, roastDay] = await Promise.all([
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
		showRoast && page === 1
			? prisma.roastDay.findUnique({
					where: { day: parisClock(new Date()).day },
					select: { priceCents: true },
				})
			: null,
	]);
	const roast =
		showRoast && page === 1
			? {
					name: 'Poulet rôti',
					unit: 'pièce',
					price: (roastDay?.priceCents ?? ROAST_PRICE_CENTS) / 100,
				}
			: null;
	const resultCount = total + Number(showRoast);
	const grocery = categories.find(c => c.name === 'Épices');
	const origin =
		q && !showRoast && articles.every(item => item.categoryId === grocery?.id)
			? null
			: originNotice(category);
	const pages = Math.ceil(total / perPage);
	if (page > 1 && page > pages) notFound();
	const roastLink = roast && (
		<Link
			href="/rotisserie"
			className="inline-flex min-h-11 items-center gap-2 text-sm text-accent hover:underline">
			<Drumstick size={18} aria-hidden />
			<span>
				<strong className="block">Poulet rôti</strong>
				<span className="text-foreground" data-nosnippet="">
					{formatPrice(roast.price)}
					<PriceMark article={roast} /> la pièce
				</span>
			</span>
			<ChevronRight size={16} aria-hidden />
			<span className="sr-only">Rôtisserie, réservation séparée</span>
		</Link>
	);
	return (
		<section className="shop-width pt-3 sm:pt-10 pb-20">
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
			<div className="grid items-center gap-2 md:grid-cols-[1fr_22rem] md:gap-6">
				<div className="flex min-h-11 items-center justify-between gap-2 md:justify-start md:gap-6">
					<h1 className="shop-heading break-words min-w-0">
						{rayonName(category) || 'Nos produits'}
					</h1>
					{!q && roastLink}
				</div>
				<form
					action="/products"
					role="search"
					className="flex min-w-0 border rounded-md focus-within:border-accent">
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
						placeholder="Rechercher un produit…"
						className="bg-transparent px-4 py-2.5 flex-1 min-w-0"
					/>
					<button
						type="submit"
						className="px-4 text-accent"
						aria-label="Rechercher">
						<Search size={20} />
					</button>
				</form>
			</div>
			<nav
				aria-label="Rayons"
				className="mt-3 grid grid-cols-3 gap-2 sm:mt-6 sm:grid-cols-6 lg:flex lg:flex-wrap">
				{['', ...categories.map(c => c.name)].map(name => (
					<Link
						key={name}
						href={categoryHref(name, 1, q)}
						scroll={false}
						aria-current={name === category ? 'page' : undefined}
						className={
							'relative flex min-h-11 items-center justify-center rounded-md px-1 py-2 text-center text-sm font-bold [overflow-wrap:anywhere] motion-safe:transition-colors lg:px-5 ' +
							(name === category
								? 'bg-accent text-accent-foreground'
								: 'bg-secondary hover:text-accent active:bg-accent/20')
						}>
						<RayonLabel name={rayonName(name) || 'Tout voir'} />
					</Link>
				))}
			</nav>
			<div className="flex flex-wrap items-center justify-between gap-x-3 py-1 text-sm sm:justify-start sm:gap-x-6 sm:py-3">
				<Dialog>
					<DialogTrigger className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-stone-300 hover:text-accent">
						<Info size={16} aria-hidden />
						Prix et retrait
					</DialogTrigger>
					<DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg text-sm leading-relaxed [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:p-3">
						<DialogTitle>Prix et retrait</DialogTitle>
						<DialogDescription className="text-foreground">
							Les prix sont estimés. Le tarif du jour s’applique au
							retrait.
						</DialogDescription>
						{resultCount > 0 && (
							<p>
								{priceNotice(roast ? [...articles, roast] : articles)}
							</p>
						)}
						{articles.some(a => isByWeight(a.unit)) && (
							<p>
								Les articles au kilo se réservent par tranches de 250 g.
							</p>
						)}
						{articles.some(a => a.unit === 'pièce') && (
							<p>
								Pour les articles à la pièce, choisissez le nombre
								souhaité.
							</p>
						)}
						{origin && (
							<p className="font-semibold text-accent">{origin}</p>
						)}
						<Link
							className="underline underline-offset-4"
							href="/faq#retrait">
							Réservation en ligne après activation au comptoir
						</Link>
					</DialogContent>
				</Dialog>
			</div>
			{q && (
				<div className="mb-6">
					{resultCount} résultat{resultCount !== 1 ? 's' : ''} pour « {q} »{' '}
					<Link className="shop-link ml-3" href={categoryHref(category)}>
						Effacer la recherche
					</Link>
				</div>
			)}
			{q && roastLink && (
				<div className="mb-4 flex items-center gap-4">
					{roastLink}
					<span className="text-sm text-muted-foreground">
						Réservation séparée
					</span>
				</div>
			)}
			{!resultCount && (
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
			{info && !q && (
				<div className="mt-8 max-w-3xl space-y-3 border-t border-white/15 pt-5">
					<p className="leading-relaxed">{info.intro}</p>
					<Link className="shop-link" href={info.href}>
						{info.recipe} →
					</Link>
				</div>
			)}
		</section>
	);
}

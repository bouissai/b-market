import { categoryHref, productHref, imageUrl } from '@/lib/catalogue';
import { prisma } from '@/lib/prisma';
import { PUBLIC_ROUTES, SITE_URL } from '@/lib/site-seo';
import type { MetadataRoute } from 'next';

export const dynamic = 'force-dynamic';

function pictures(...urls: (string | null)[]) {
	return urls
		.map(imageUrl)
		.filter(path => path !== '/images/no-img.png')
		.map(path => new URL(path, SITE_URL).href);
}
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const pages = PUBLIC_ROUTES.map(route => ({
		url: SITE_URL + route,
		...(route === '/'
			? {
					images: pictures(
						'/images/cote-de-boeuf.webp',
						'/images/comptoir-bouissa.webp',
					),
				}
			: {}),
	}));
	const select = { id: true, updatedAt: true, image: true };
	const [articles, recipes, categories] = await Promise.all([
		prisma.article.findMany({
			where: { archivedAt: null },
			select,
			orderBy: { id: 'asc' },
		}),
		prisma.recipe.findMany({ select, orderBy: { id: 'asc' } }),
		prisma.category.findMany({
			where: { articles: { some: { archivedAt: null } } },
			select: {
				name: true,
				image: true,
				updatedAt: true,
				articles: {
					where: { archivedAt: null },
					orderBy: { updatedAt: 'desc' },
					take: 1,
					select: { updatedAt: true },
				},
			},
			orderBy: { name: 'asc' },
		}),
	]);
	return [
		...pages,
		...categories.map(({ name, image, updatedAt, articles }) => ({
			url: SITE_URL + categoryHref(name),
			images: pictures(image),
			lastModified:
				articles[0]?.updatedAt > updatedAt
					? articles[0].updatedAt
					: updatedAt,
		})),
		...articles.map(({ id, updatedAt, image }) => ({
			url: SITE_URL + productHref(id),
			lastModified: updatedAt,
			images: pictures(image),
		})),
		...recipes.map(({ id, updatedAt, image }) => ({
			url: SITE_URL + '/recipes/' + encodeURIComponent(id),
			lastModified: updatedAt,
			images: pictures(image),
		})),
	];
}

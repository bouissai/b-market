import { categoryHref, productHref } from '@/lib/catalogue';
import { prisma } from '@/lib/prisma';
import { PUBLIC_ROUTES, SITE_URL } from '@/lib/site-seo';
import type { MetadataRoute } from 'next';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const pages = PUBLIC_ROUTES.map(route => ({ url: SITE_URL + route }));
	const select = { id: true, updatedAt: true };
	const [articles, recipes, categories] = await Promise.all([
		prisma.article.findMany({ select }),
		prisma.recipe.findMany({ select }),
		prisma.category.findMany({
			where: { articles: { some: {} } },
			select: { name: true },
		}),
	]);
	return [
		...pages,
		...categories.map(({ name }) => ({ url: SITE_URL + categoryHref(name) })),
		...articles.map(({ id, updatedAt }) => ({
			url: SITE_URL + productHref(id),
			lastModified: updatedAt,
		})),
		...recipes.map(({ id, updatedAt }) => ({
			url: SITE_URL + '/recipes/' + encodeURIComponent(id),
			lastModified: updatedAt,
		})),
	];
}

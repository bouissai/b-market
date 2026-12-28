import { articleKey, newArticle as newArticleInput } from '@/lib/article-admin';
import { requireAdmin } from '@/lib/auth-guards';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ArticleGetDto } from '@/types/article';
import { z } from 'zod';

const MAX_LIMIT = 1000;

const QueryParamsSchema = z.object({
	categoryId: z.string().optional(),
	page: z.coerce.number().int().positive().max(10000).optional(),
	limit: z.coerce.number().int().positive().max(MAX_LIMIT).optional(),
});

// 1. Récupérer tous les articles
export async function GET(req: Request) {
	try {
		const { searchParams } = new URL(req.url);
		const params = Object.fromEntries(searchParams.entries());
		const result = QueryParamsSchema.safeParse(params);

		if (!result.success) {
			return NextResponse.json(
				{
					message: 'Paramètres de requête invalides',
					errors: result.error.format(),
				},
				{ status: 400 },
			);
		}

		const { categoryId, page, limit } = result.data;
		const whereClause: { categoryId?: string; archivedAt: null } = {
			archivedAt: null,
		};

		if (categoryId) {
			const categoryExists = await prisma.category.findUnique({
				where: { id: categoryId },
				select: { id: true },
			});

			if (!categoryExists) {
				return NextResponse.json(
					{ message: `La catégorie '${categoryId}' n'existe pas` },
					{ status: 400 },
				);
			}

			whereClause.categoryId = categoryId;
		}

		let actualPage = undefined;
		let actualLimit = undefined;
		let skip = 0;

		if (limit) {
			actualPage = page ?? 1;
			actualLimit = limit;
			skip = (actualPage - 1) * actualLimit;
		}

		const [articles, total] = await Promise.all([
			prisma.article.findMany({
				where: whereClause,
				skip,
				...(actualLimit ? { take: actualLimit } : {}),
				include: {
					category: {
						select: { name: true },
					},
				},
			}),
			prisma.article.count({ where: whereClause }),
		]);

		const articlesDto: ArticleGetDto[] = articles.map(article => ({
			id: article.id,
			version: article.updatedAt.toISOString(),
			name: article.name,
			unit: article.unit,
			price: article.price,
			image: article.image,
			description: article.description || '',
			categoryId: article.categoryId,
			categoryName: article.category?.name || 'Sans catégorie',
		}));

		return NextResponse.json(
			{ articles: articlesDto, total },
			{ status: 200 },
		);
	} catch (error) {
		console.error('Erreur lors de la récupération des articles :', error);
		return NextResponse.json(
			{ message: 'Échec de la récupération des articles' },
			{ status: 500 },
		);
	}
}

// 2. Ajouter un article
export async function POST(req: NextRequest) {
	const adminCheck = await requireAdmin();
	if (adminCheck instanceof NextResponse) return adminCheck;

	try {
		const parsed = newArticleInput.safeParse(await req.json());
		if (!parsed.success)
			return NextResponse.json(
				{
					message:
						'Vérifiez le nom, le prix TTC, l’unité et le rayon du produit.',
				},
				{ status: 400 },
			);
		const { name, image, description, price, unit, categoryId } = parsed.data;
		const names = await prisma.article.findMany({ select: { name: true } });
		if (names.some(item => articleKey(item.name) === articleKey(name))) {
			return NextResponse.json(
				{ message: `Un article portant le nom '${name}' existe déjà` },
				{ status: 409 },
			);
		}

		const category = await prisma.category.findUnique({
			where: { id: categoryId },
		});

		if (!category) {
			return NextResponse.json(
				{ message: `La catégorie '${categoryId}' n'existe pas` },
				{ status: 400 },
			);
		}

		const newArticle = await prisma.article.create({
			data: {
				name: name,
				image: image || '',
				price: price,
				unit: unit,
				description: description || '',
				category: {
					connect: { id: category.id },
				},
			},
			include: {
				category: {
					select: { name: true },
				},
			},
		});

		const articleGetDto: ArticleGetDto = {
			id: newArticle.id,
			version: newArticle.updatedAt.toISOString(),
			name: newArticle.name,
			unit: newArticle.unit,
			price: newArticle.price,
			image: newArticle.image,
			description: newArticle.description || '',
			categoryId: newArticle.categoryId,
			categoryName: newArticle.category.name,
		};

		return NextResponse.json(articleGetDto, { status: 201 });
	} catch (error) {
		if (error instanceof SyntaxError) {
			return NextResponse.json(
				{ message: 'Format JSON invalide' },
				{ status: 400 },
			);
		}

		return NextResponse.json(
			{ message: "Échec de la création de l'article" },
			{ status: 500 },
		);
	}
}

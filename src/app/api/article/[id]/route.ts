import { articleEdit, articleKey } from '@/lib/article-admin';
import { unitChanged } from '@/lib/quantities';
import { requireAdmin } from '@/lib/auth-guards';
import { prisma } from '@/lib/prisma';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

import { ArticleGetDto } from '@/types/article';
import { NextRequest, NextResponse } from 'next/server';

// Récupérer un article par ID
export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const id = (await params).id;

		// Vérification si l'ID est valide
		if (!id) {
			return NextResponse.json(
				{ message: "L'ID de l'article est requis" },
				{ status: 400 },
			);
		}

		// Recherche de l'article
		const article = await prisma.article.findUnique({
			where: { id, archivedAt: null },
		});

		if (!article) {
			return NextResponse.json(
				{ message: 'Article not found' },
				{ status: 404 },
			);
		}

		return NextResponse.json(article, { status: 200 });
	} catch (error) {
		console.error('Failed to fetch article:', error);
		return NextResponse.json(
			{ message: 'Failed to fetch article' },
			{ status: 500 },
		);
	}
}

// Mettre à jour un article par ID
export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const adminCheck = await requireAdmin();
	if (adminCheck instanceof NextResponse) return adminCheck;

	try {
		const id = (await params).id;

		if (!id) {
			return NextResponse.json(
				{ message: "L'ID de l'article est requis" },
				{ status: 400 },
			);
		}

		const parsed = articleEdit.safeParse(
			await request.json().catch(() => null),
		);
		if (!parsed.success || (parsed.data.id && parsed.data.id !== id))
			return NextResponse.json(
				{ message: 'Vérifiez les champs et le prix TTC du produit.' },
				{ status: 400 },
			);
		const {
			name,
			image,
			description,
			price,
			unit,
			categoryName,
			expectedVersion,
		} = parsed.data;
		const existingArticle = await prisma.article.findUnique({
			where: { id, archivedAt: null },
			include: {
				_count: { select: { recipeIngredients: true, cartItems: true } },
			},
		});
		if (!existingArticle)
			return NextResponse.json(
				{ message: 'Article introuvable.' },
				{ status: 404 },
			);
		if (
			expectedVersion &&
			existingArticle.updatedAt.toISOString() !== expectedVersion
		)
			return NextResponse.json(
				{
					message:
						'Cette fiche a changé. Actualisez les produits et vérifiez le nouveau prix.',
				},
				{ status: 409 },
			);
		if (
			unit &&
			unitChanged(existingArticle.unit, unit) &&
			(existingArticle._count.recipeIngredients ||
				existingArticle._count.cartItems)
		)
			return NextResponse.json(
				{
					message:
						'Un panier ou une recette utilise encore cette unité. Créez une fiche distincte pour ce conditionnement.',
				},
				{ status: 409 },
			);
		// Vérifier si une catégorie valide est fournie
		let category;
		if (categoryName) {
			category = await prisma.category.findUnique({
				where: { name: categoryName },
			});

			if (!category) {
				console.error(`❌ La catégorie '${categoryName}' n'existe pas`);
				return NextResponse.json(
					{ message: `La catégorie '${categoryName}' n'existe pas` },
					{ status: 400 },
				);
			}
		}

		// Vérifier si un autre article avec le même nom existe déjà
		if (name && name !== existingArticle.name) {
			const others = await prisma.article.findMany({
				where: { id: { not: id } },
				select: { name: true },
			});
			if (others.some(item => articleKey(item.name) === articleKey(name)))
				return NextResponse.json(
					{ message: 'Un produit porte déjà ce nom.' },
					{ status: 409 },
				);
		}
		const updatedArticle = await prisma.article.update({
			where: { id, updatedAt: existingArticle.updatedAt },
			data: {
				name,
				image,
				description,
				price,
				unit,
				category: category ? { connect: { id: category.id } } : undefined,
			},
			include: {
				category: {
					select: { name: true },
				},
			},
		});

		const articleGetDto: ArticleGetDto = {
			id: updatedArticle.id,
			version: updatedArticle.updatedAt.toISOString(),
			name: updatedArticle.name,
			unit: updatedArticle.unit,
			price: updatedArticle.price,
			image: updatedArticle.image,
			description: updatedArticle.description || '',
			categoryId: updatedArticle.categoryId,
			categoryName: updatedArticle.category.name,
		};

		return NextResponse.json(articleGetDto, { status: 200 });
	} catch (error) {
		if (error instanceof PrismaClientKnownRequestError) {
			if (error.code === 'P2025' || error.code === 'P2002')
				return NextResponse.json(
					{
						message:
							'Le catalogue a changé. Actualisez les produits et vérifiez le nom et le prix.',
					},
					{ status: 409 },
				);
			return NextResponse.json(
				{ message: 'Erreur de base de données' },
				{ status: 500 },
			);
		}

		return NextResponse.json(
			{ message: 'Erreur serveur lors de la mise à jour.' },
			{ status: 500 },
		);
	}
}

export async function DELETE(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const adminCheck = await requireAdmin();
	if (adminCheck instanceof NextResponse) return adminCheck;

	try {
		const id = (await params).id;
		// 1️⃣ Vérification de l'ID
		if (!id) {
			console.error('❌ ID manquant !');
			return NextResponse.json(
				{ message: "L'ID de l'article est requis" },
				{ status: 400 },
			);
		}

		// 2️⃣ Vérifier si l'article existe
		const existingArticle = await prisma.article.findUnique({
			where: { id, archivedAt: null },
		});

		if (!existingArticle) {
			console.error('❌ Article introuvable !');
			return NextResponse.json(
				{ message: 'Article introuvable' },
				{ status: 404 },
			);
		}

		// 3️⃣ Vérifier si l'article est utilisé dans une commande via OrderItem
		const linkedOrderItems = await prisma.orderItem.findFirst({
			where: {
				articleId: id, // Vérifie si cet article est utilisé dans une commande
			},
		});

		if (linkedOrderItems) {
			return NextResponse.json(
				{
					message:
						"Impossible de supprimer l'article : Il est utilisé dans une commande.",
				},
				{ status: 400 },
			);
		}

		// 4️⃣ Vérifier si l'article est dans un panier
		const linkedCartItems = await prisma.cartItem.findFirst({
			where: {
				articleId: id, // Vérifie si l'article est présent dans un panier
			},
		});

		if (linkedCartItems) {
			return NextResponse.json(
				{
					message:
						"Impossible de supprimer l'article : Il est présent dans un panier.",
				},
				{ status: 400 },
			);
		}

		// Suppression de l'article
		await prisma.article.delete({
			where: { id },
		});

		return NextResponse.json(
			{ message: 'Article supprimé avec succès' },
			{ status: 200 },
		);
	} catch (error) {
		console.error("Erreur lors de la suppression de l'article:", error);

		if (error instanceof PrismaClientKnownRequestError) {
			if (error.code === 'P2025') {
				return NextResponse.json(
					{ message: 'Article introuvable' },
					{ status: 404 },
				);
			}
			return NextResponse.json(
				{ message: 'Erreur de base de données' },
				{ status: 500 },
			);
		}

		return NextResponse.json(
			{ message: 'Erreur serveur lors de la suppression.' },
			{ status: 500 },
		);
	}
}

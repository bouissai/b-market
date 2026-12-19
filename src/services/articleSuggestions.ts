import type { PrismaClient } from '@prisma/client';
import {
	choicesInput,
	planSuggestions,
	type Selection,
} from '@/lib/article-suggestions';

export class MissingRayon extends Error {}

export async function publishSuggestions(
	db: PrismaClient,
	selection: Selection,
	preview = false,
) {
	const choices = choicesInput.parse(selection);
	return db.$transaction(
		async tx => {
			const [articles, categories] = await Promise.all([
				tx.article.findMany({ select: { name: true } }),
				tx.category.findMany({ select: { id: true, name: true } }),
			]);
			const plan = planSuggestions(articles, categories);
			const data = choices.flatMap(({ id, price }) => {
				const item = plan.find(s => s.id === id)!;
				if (item.exists) return [];
				if (!item.categoryId)
					throw new MissingRayon(
						'Vérifiez le rayon « ' + item.rayon + ' » avant de publier.',
					);
				return [
					{
						name: item.name,
						price,
						unit: 'kg',
						categoryId: item.categoryId,
						description: item.description,
						// Le catalogue signale en clair qu’il s’agit d’une image du rayon.
						image: '/images/no-img.png',
					},
				];
			});
			if (preview)
				return {
					added: 0,
					skipped: choices.length - data.length,
					preview: data,
				};
			const { count } = data.length
				? await tx.article.createMany({ data, skipDuplicates: true })
				: { count: 0 };
			return { added: count, skipped: choices.length - count };
		},
		{ isolationLevel: 'Serializable' },
	);
}

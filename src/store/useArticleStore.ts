import { toast } from '@/hooks/use-toast';
import type {
	ArticleGetDto,
	ArticlePostDto,
	ArticlePutDto,
} from '@/types/article';
import { create } from 'zustand';
import { useImageStore } from './useImageStore';
import { extractPublicId } from '@/lib/helpers/extractPublicId';

type ArticleStore = {
	articles: ArticleGetDto[];
	selectedArticle: ArticleGetDto | null;
	mode: 'new' | 'edit' | 'delete' | null;
	isLoading: boolean;
	error: string | null;
	totalArticles: number;
	fetchArticles: (
		categoryId?: string,
		page?: number,
		limit?: number,
	) => Promise<void>;
	addArticle: (newArticle: ArticlePostDto) => Promise<ArticleGetDto | null>;
	updateArticle: (
		updatedArticle: ArticlePutDto,
	) => Promise<ArticleGetDto | null>;
	setSelectedArticle: (
		article: ArticleGetDto | null,
		mode: null | 'edit' | 'delete' | 'new',
	) => void;
	deleteArticle: () => Promise<boolean>;
};

export const useArticleStore = create<ArticleStore>((set, get) => ({
	articles: [],
	selectedArticle: null,
	isLoading: false,
	error: null,
	mode: null,
	totalArticles: 0,

	fetchArticles: async (
		categoryId?: string,
		page?: number,
		limit?: number,
	) => {
		set({ isLoading: true, error: null });

		try {
			const url = new URL('/api/article', window.location.origin);
			if (categoryId) url.searchParams.append('categoryId', categoryId);
			if (page) url.searchParams.append('page', page.toString());
			if (limit) url.searchParams.append('limit', limit.toString());

			const response = await fetch(url);

			if (!response.ok)
				throw new Error('Erreur lors du chargement des articles');

			const data = await response.json();

			set({
				articles: data.articles,
				totalArticles: data.total,
				isLoading: false,
			});
		} catch (error) {
			set({
				error:
					error instanceof Error
						? error.message
						: 'Une erreur est survenue',
				isLoading: false,
			});
		}
	},

	setSelectedArticle: (
		article: ArticleGetDto | null,
		mode: null | 'edit' | 'delete' | 'new',
	) => {
		set({ selectedArticle: article, mode, ...(mode ? { error: null } : {}) });
	},
	addArticle: async (articleData: ArticlePostDto) => {
		set({ error: null });

		try {
			const response = await fetch('/api/article', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(articleData),
			});

			if (!response.ok) {
				const errorResponse = await response.json();
				throw new Error(errorResponse.message || 'Erreur inconnue');
			}

			const newArticle = await response.json();

			set(state => ({
				articles: [...state.articles, newArticle],
				totalArticles: state.totalArticles + 1,
				isLoading: false,
			}));

			toast({
				title: 'Succès',
				description: 'Article ajouté avec succès',
			});

			return newArticle;
		} catch (error) {
			set({
				error:
					error instanceof Error
						? error.message
						: 'Une erreur est survenue',
				isLoading: false,
			});

			return null;
		}
	},

	updateArticle: async (articleData: ArticlePutDto) => {
		set({ error: null });

		try {
			const response = await fetch(`/api/article/${articleData.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(articleData),
			});

			if (!response.ok) {
				const errorResponse = await response.json();
				throw new Error(errorResponse.message || 'Erreur inconnue');
			}

			const updatedArticle = await response.json();

			set(state => ({
				articles: state.articles.map(a =>
					a.id === updatedArticle.id ? updatedArticle : a,
				),
				isLoading: false,
			}));

			toast({
				title: 'Succès',
				description: 'Article modifié avec succès',
			});

			return updatedArticle;
		} catch (error) {
			set({
				error:
					error instanceof Error
						? error.message
						: 'Une erreur est survenue',
				isLoading: false,
			});

			return null;
		}
	},

	deleteArticle: async () => {
		const { selectedArticle } = get();
		if (!selectedArticle) return false;

		const { deleteImage, defaultImageUrl } = useImageStore.getState();
		const publicId = extractPublicId(selectedArticle.image, defaultImageUrl);

		try {
			const response = await fetch(`/api/article/${selectedArticle.id}`, {
				method: 'DELETE',
				// Le proxy exige une longueur explicite pour transmettre la requête.
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({}),
			});
			const data = await response.json();

			if (!response.ok) {
				toast({
					title: 'Erreur',
					description:
						data.message ||
						'Une erreur est survenue lors de la suppression',
					variant: 'destructive',
				});
				return false;
			}

			set(state => ({
				articles: state.articles.filter(a => a.id !== selectedArticle.id),
				totalArticles: Math.max(state.totalArticles - 1, 0),
				selectedArticle: null,
			}));
			// Supprimer l'image de Cloudinary si elle existe
			if (publicId) {
				await deleteImage(publicId);
			}
			return true;
		} catch {
			toast({
				title: 'Erreur',
				description: 'Une erreur est survenue lors de la suppression',
				variant: 'destructive',
			});
			return false;
		}
	},
}));

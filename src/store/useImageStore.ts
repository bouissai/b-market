import { toast } from '@/hooks/use-toast';
import type { ArticleImageDetails } from '@/types/image';
import { create } from 'zustand';

export type ImageFolder = 'products' | 'categories' | 'recipes';
type ImageUpdates = {
	tags?: string[];
	context?: { alt?: string; caption?: string };
};

type ImageStore = {
	images: ArticleImageDetails[];
	defaultImageUrl: string;
	fetchImages: () => Promise<void>;
	deleteImage: (publicId: string) => Promise<void>;
	updateImage: (publicId: string, updates: ImageUpdates) => Promise<void>;
	uploadImage: (file: File, folder: ImageFolder) => Promise<string>;
};

const endpoint = '/api/cloudinary';

export const useImageStore = create<ImageStore>(set => ({
	images: [],
	defaultImageUrl: '/images/no-img.png',

	fetchImages: async () => {
		try {
			const response = await fetch(endpoint, { cache: 'no-store' });
			if (!response.ok) throw new Error();
			const { images } = await response.json();
			set({ images });
		} catch {
			set({ images: [] });
			toast({ title: 'Bibliothèque indisponible.', variant: 'destructive' });
		}
	},

	uploadImage: async (file, folder) => {
		const body = new FormData();
		body.append('file', file);
		body.append('folder', folder);
		const response = await fetch(endpoint, { method: 'POST', body });
		if (!response.ok) throw new Error('Échec du transfert.');
		const image: ArticleImageDetails = await response.json();
		set(state => ({ images: [image, ...state.images] }));
		return image.secure_url;
	},

	updateImage: async (publicId, updates) => {
		try {
			const response = await fetch(endpoint, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ publicId, updates }),
			});
			if (!response.ok) throw new Error();
			set(state => ({
				images: state.images.map(image =>
					image.public_id === publicId ? { ...image, ...updates } : image,
				),
			}));
		} catch {
			toast({
				title: 'Mise à jour de l’image impossible.',
				variant: 'destructive',
			});
		}
	},

	deleteImage: async publicId => {
		try {
			const response = await fetch(
				endpoint + '?publicId=' + encodeURIComponent(publicId),
				{
					method: 'DELETE',
				},
			);
			if (!response.ok) throw new Error();
			const { deleted } = await response.json();
			if (deleted)
				set(state => ({
					images: state.images.filter(
						image => image.public_id !== publicId,
					),
				}));
		} catch {
			toast({
				title: 'Suppression de l’image inutilisée impossible.',
				variant: 'destructive',
			});
		}
	},
}));

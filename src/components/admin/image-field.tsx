'use client';

import Image from 'next/image';
import { type ChangeEvent, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { imageUrl as safeImage } from '@/lib/catalogue';
import { extractPublicId } from '@/lib/helpers/extractPublicId';
import { type ImageFolder, useImageStore } from '@/store/useImageStore';

export type ImageProps = {
	imageUrl: string;
	setImageUrl: (url: string) => void;
	onUploadSuccess?: (url: string) => void;
	onUploading?: (busy: boolean) => void;
};

const labels = {
	products: 'Image de l’article',
	categories: 'Image de la catégorie',
	recipes: 'Image de la recette',
};

export function ImageField({
	folder,
	imageUrl,
	setImageUrl,
	onUploadSuccess,
	onUploading,
}: ImageProps & { folder: ImageFolder }) {
	const { toast } = useToast();
	const { uploadImage, deleteImage, defaultImageUrl } = useImageStore();
	const [uploading, setUploading] = useState(false);
	const input = useRef<HTMLInputElement>(null);
	const hint = useId();
	const url = safeImage(imageUrl);

	async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		event.target.value = '';
		if (!file) return;
		if (
			!file.size ||
			file.size > 5 * 1024 * 1024 ||
			!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
		) {
			toast({
				title: 'Choisissez un JPEG, PNG ou WebP de 5 Mio maximum.',
				variant: 'destructive',
			});
			return;
		}

		setUploading(true);
		onUploading?.(true);
		try {
			const uploaded = await uploadImage(file, folder);
			if (!input.current) {
				// Le formulaire a été fermé avant la fin de l’envoi.
				const id = extractPublicId(uploaded, defaultImageUrl);
				if (id) await deleteImage(id);
				return;
			}
			setImageUrl(uploaded);
			onUploadSuccess?.(uploaded);
			toast({
				title: 'Image importée. Enregistrez la fiche pour la conserver.',
			});
		} catch {
			toast({
				title: 'Import impossible.',
				description:
					'Vérifiez le format et les dimensions de l’image ou réessayez plus tard.',
				variant: 'destructive',
			});
		} finally {
			setUploading(false);
			onUploading?.(false);
		}
	}

	return (
		<fieldset className="space-y-2" disabled={uploading}>
			<legend className="text-sm font-medium">{labels[folder]}</legend>
			<div className="relative h-36 overflow-hidden rounded-md border bg-muted/20">
				<Image
					src={url}
					alt={labels[folder]}
					fill
					sizes="420px"
					className="object-contain"
				/>
			</div>
			<p id={hint} className="text-sm">
				JPEG, PNG ou WebP fixe, 5 Mio et 24 mégapixels maximum.
			</p>
			<input
				ref={input}
				type="file"
				accept="image/jpeg,image/png,image/webp"
				hidden
				onChange={handleUpload}
			/>
			<Input value={url} readOnly aria-label="Adresse de l’image" />
			<div className="flex flex-wrap gap-2">
				<Button
					type="button"
					variant="outline"
					aria-describedby={hint}
					onClick={() => input.current?.click()}>
					{uploading ? 'Envoi en cours…' : 'Importer une image'}
				</Button>
				{url !== defaultImageUrl && (
					<Button
						type="button"
						variant="destructive"
						onClick={() => setImageUrl(defaultImageUrl)}>
						Retirer l’image
					</Button>
				)}
			</div>
		</fieldset>
	);
}

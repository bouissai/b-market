import { randomUUID } from 'node:crypto';
import { type UploadApiResponse, v2 as cloudinary } from 'cloudinary';
import sharp from 'sharp';
import { z } from 'zod';

cloudinary.config({
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_API_SECRET,
	secure: true,
});

export const imageFolder = z.enum(['products', 'categories', 'recipes']);
export const imageId = z
	.string()
	.max(200)
	.regex(/^[\w-]+(?:\/[\w-]+)*$/);
export const maxImageBytes = 5 * 1024 * 1024;

function imageFormat(bytes: Buffer) {
	if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'jpeg';
	if (bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a')
		return 'png';
	if (
		bytes.toString('latin1', 0, 4) === 'RIFF' &&
		bytes.toString('latin1', 8, 12) === 'WEBP'
	)
		return 'webp';
	return null;
}

// N'envoyer au prestataire que les pixels réencodés, sans nom ni EXIF d'origine.
export async function prepareImage(file: File) {
	if (!file.size || file.size > maxImageBytes) return null;
	try {
		const bytes = Buffer.from(await file.arrayBuffer());
		const format = imageFormat(bytes);
		if (!format || file.type !== 'image/' + format) return null;
		const image = sharp(bytes, {
			limitInputPixels: 24_000_000,
			failOn: 'warning',
		});
		const meta = await image.metadata();
		if (meta.format !== format || (meta.pages ?? 1) !== 1) return null;
		return await image
			.autoOrient()
			.resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
			.webp({ quality: 85 })
			.toBuffer();
	} catch {
		return null;
	}
}

export function uploadImage(data: Buffer, folder: z.infer<typeof imageFolder>) {
	return new Promise<UploadApiResponse>((resolve, reject) => {
		const stream = cloudinary.uploader.upload_stream(
			{
				resource_type: 'image',
				format: 'webp',
				public_id: folder + '/' + randomUUID(),
				overwrite: false,
				disable_promises: true,
				timeout: 30_000,
			},
			(error, result) => {
				if (error || !result) reject(new Error('Échec du transfert.'));
				else resolve(result);
			},
		);
		stream.on('error', reject);
		stream.end(data);
	});
}

// Certaines photos sont partagées entre plusieurs fiches. Ne jamais les
// supprimer si un enregistrement les référence encore, même après un échec de sauvegarde.
export async function removeUnusedImage(publicId: string) {
	const { prisma } = await import('@/lib/prisma');
	const query = {
		where: { image: { contains: '/' + imageId.parse(publicId) + '.' } },
		select: { id: true },
	};
	const references = await Promise.all([
		prisma.article.findFirst(query),
		prisma.category.findFirst(query),
		prisma.recipe.findFirst(query),
	]);
	if (references.some(Boolean)) return false;
	const result = await cloudinary.uploader.destroy(publicId, {
		resource_type: 'image',
	});
	if (!['ok', 'not found'].includes(result.result))
		throw new Error('Suppression impossible.');
	return true;
}

export default cloudinary;

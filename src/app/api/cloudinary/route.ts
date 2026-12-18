import { requireAdmin } from '@/lib/auth-guards';
import cloudinary, {
	imageFolder,
	imageId,
	maxImageBytes,
	prepareImage,
	removeUnusedImage,
	uploadImage,
} from '@/lib/cloudinary';
import { NextResponse } from 'next/server';
import { z } from 'zod';

// Réponse publique de l'API interne. Ne jamais transmettre la signature du prestataire.
const imageSchema = z
	.object({
		asset_id: z.string(),
		public_id: z.string(),
		format: z.string(),
		version: z.number(),
		resource_type: z.literal('image'),
		type: z.string(),
		created_at: z.string(),
		bytes: z.number(),
		width: z.number(),
		height: z.number(),
		asset_folder: z.string().optional(),
		folder: z.string().optional(),
		display_name: z.string().optional(),
		original_filename: z.string().optional(),
		secure_url: z
			.string()
			.regex(/^https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\//),
	})
	.transform(({ folder, original_filename, ...image }) => ({
		...image,
		asset_folder: image.asset_folder ?? folder ?? '',
		display_name: image.display_name ?? original_filename ?? image.public_id,
		url: image.secure_url,
	}));

const metadata = z
	.object({
		publicId: imageId,
		updates: z
			.object({
				tags: z.array(z.string().trim().min(1).max(64)).max(25).optional(),
				context: z
					.object({
						alt: z.string().trim().max(300).optional(),
						caption: z.string().trim().max(500).optional(),
					})
					.strict()
					.optional(),
			})
			.strict()
			.refine(value => value.tags || value.context),
	})
	.strict();

function error(status: number, message: string) {
	return NextResponse.json({ message }, { status });
}

export async function GET() {
	const admin = await requireAdmin();
	if (admin instanceof NextResponse) return admin;
	try {
		const result = await cloudinary.api.resources({
			type: 'upload',
			resource_type: 'image',
			max_results: 100,
		});
		return NextResponse.json({
			images: imageSchema.array().parse(result.resources),
		});
	} catch {
		return error(502, 'Bibliothèque d’images indisponible.');
	}
}

export async function POST(request: Request) {
	const admin = await requireAdmin();
	if (admin instanceof NextResponse) return admin;

	if (
		!request.headers.get('content-type')?.startsWith('multipart/form-data;')
	) {
		return error(415, 'Formulaire de fichier attendu.');
	}
	const form = await request.formData().catch(() => null);
	const folder = imageFolder.safeParse(form?.get('folder'));
	const file = form?.get('file');
	if (
		!form ||
		[...form.keys()].length !== 2 ||
		!folder.success ||
		!(file instanceof File)
	) {
		return error(400, 'Indiquez une image et une destination valide.');
	}
	if (file.size > maxImageBytes) return error(413, 'L’image dépasse 5 Mio.');
	const image = await prepareImage(file);
	if (!image)
		return error(
			415,
			'Choisissez une image JPEG, PNG ou WebP valide de 24 mégapixels maximum.',
		);
	try {
		const uploaded = await uploadImage(image, folder.data);
		return NextResponse.json(imageSchema.parse(uploaded), { status: 201 });
	} catch {
		return error(502, 'Impossible de transférer l’image.');
	}
}

export async function DELETE(request: Request) {
	const admin = await requireAdmin();
	if (admin instanceof NextResponse) return admin;
	const id = imageId.safeParse(
		new URL(request.url).searchParams.get('publicId'),
	);
	if (!id.success) return error(400, 'Identifiant d’image invalide.');
	try {
		const deleted = await removeUnusedImage(id.data);
		return NextResponse.json({ deleted });
	} catch {
		return error(502, 'Impossible de supprimer l’image.');
	}
}

export async function PATCH(request: Request) {
	const admin = await requireAdmin();
	if (admin instanceof NextResponse) return admin;
	const input = metadata.safeParse(await request.json().catch(() => null));
	if (!input.success) return error(400, 'Métadonnées invalides.');
	try {
		await cloudinary.api.update(input.data.publicId, input.data.updates);
		return NextResponse.json({ message: 'Image mise à jour.' });
	} catch {
		return error(502, 'Impossible de mettre à jour l’image.');
	}
}

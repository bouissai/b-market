import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import {
	imageFolder,
	imageId,
	maxImageBytes,
	prepareImage,
} from './cloudinary';
import { extractPublicId } from './helpers/extractPublicId';

function file(bytes: Uint8Array, type: string) {
	return new File([new Uint8Array(bytes)], 'photo.jpg', { type });
}

test('Importe JPEG, PNG et WebP en WebP sans métadonnées ni agrandissement', async () => {
	for (const format of ['jpeg', 'png', 'webp'] as const) {
		const bytes = await sharp({
			create: { width: 120, height: 80, channels: 3, background: 'white' },
		})
			.withMetadata({ orientation: 6 })
			.toFormat(format)
			.toBuffer();
		const data = await prepareImage(file(bytes, 'image/' + format));
		assert.ok(data);
		const image = await sharp(data).metadata();
		assert.equal(image.format, 'webp');
		assert.equal(image.exif, undefined);
		assert.equal(image.orientation, undefined);
		assert.equal(image.width, 80);
		assert.equal(image.height, 120);
	}
});

test('Limite à 1920 pixels et écarte les données invalides ou trop volumineuses', async () => {
	const buffer = await sharp({
		create: { width: 2400, height: 120, channels: 3, background: 'white' },
	})
		.png()
		.toBuffer();
	const result = await prepareImage(file(buffer, 'image/png'));
	assert.ok(result);
	assert.equal((await sharp(result).metadata()).width, 1920);
	assert.equal(await prepareImage(file(buffer, 'image/jpeg')), null);
	assert.equal(
		await prepareImage(file(buffer.subarray(0, 20), 'image/png')),
		null,
	);
	assert.equal(
		await prepareImage(file(Buffer.from('<svg></svg>'), 'image/png')),
		null,
	);
	assert.equal(
		await prepareImage(file(Buffer.alloc(maxImageBytes + 1), 'image/jpeg')),
		null,
	);
});

test('Autorise les destinations prévues et les identifiants de médias versionnés', () => {
	assert.equal(imageFolder.safeParse('products').success, true);
	assert.equal(imageFolder.safeParse('other').success, false);
	assert.equal(imageId.safeParse('../other').success, false);
	assert.equal(
		extractPublicId(
			'https://res.cloudinary.com/demo/image/upload/v123/recipes/p-1.webp',
			'',
		),
		'recipes/p-1',
	);
	assert.equal(extractPublicId('https://example.org/v123/p-1.webp', ''), null);
	assert.equal(
		extractPublicId(
			'https://res.cloudinary.com/demo/image/upload/v123/p.png',
			'',
		),
		'p',
	);
});

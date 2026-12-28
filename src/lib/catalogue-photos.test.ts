import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { licenses, photos } from '../app/(site)/mentions-legales/photos.json';
import { suggestions } from './article-suggestions';
import { imageUrl } from './catalogue';

test('Chaque crédit renvoie à une photo locale, un auteur et une licence', () => {
	for (const [id, photo] of Object.entries(photos)) {
		assert.ok(existsSync(`public/images/${id}.webp`), id);
		assert.ok(photo.author.trim(), id);
		assert.equal(new URL(photo.source).protocol, 'https:', id);
		assert.ok(Object.hasOwn(licenses, photo.license), id);
	}
});

test('Les fiches proposées disposent de photos utilisables par la boutique', () => {
	for (const { image } of suggestions) {
		assert.equal(imageUrl(image), image);
		assert.ok(existsSync('public' + image), image);
	}
});

// Seules les URL d’images Cloudinary versionnées identifient un média à nettoyer.
export function extractPublicId(url: string, defaultImageUrl: string) {
	if (!url || url === defaultImageUrl) return null;
	const match =
		/^https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/v\d+\/([\w-]+(?:\/[\w-]+)*)\.\w+(?:[?#].*)?$/.exec(
			url,
		);
	return match?.[1] ?? null;
}

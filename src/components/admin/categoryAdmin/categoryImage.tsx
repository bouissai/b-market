import { ImageField, type ImageProps } from '../image-field';

export function CategoryImage(props: ImageProps) {
	return <ImageField {...props} folder="categories" />;
}

import { ImageField, type ImageProps } from '../image-field';

export function ArticleImage(props: ImageProps) {
	return <ImageField {...props} folder="products" />;
}

import { ImageField, type ImageProps } from '../image-field';

export function RecipeImage(props: ImageProps) {
	return <ImageField {...props} folder="recipes" />;
}

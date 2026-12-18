import { ArticleGetDto } from './article';

export type CartItem = {
	article: Partial<ArticleGetDto>;
	quantity: number;
	unitAtAdd?: string | null;
};

export type CartGetDto = {
	id: string;
	userId: string;
	cartItems: CartItem[];
};

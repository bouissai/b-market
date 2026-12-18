import { isByWeight, linePrice } from '@/lib/quantities';
import { imageUrl, productHref, unitPrice } from '@/lib/catalogue';
import { formatPrice } from '@/lib/reservation';
import { type ArticleGetDto } from '@/types/article';
import { ShopImage } from '@/components/site/shop-image';
import Link from 'next/link';
import { AddToCart } from './product-card';

export function Price({ article }: { article: ArticleGetDto }) {
	const reference = unitPrice(article.price, article.unit);
	return (
		<div data-nosnippet="">
			<p className="text-xs text-muted-foreground">Prix indicatif TTC</p>
			<p className="font-bold text-lg">
				{formatPrice(article.price)}{' '}
				<small className="text-sm font-normal text-muted-foreground">
					/ {isByWeight(article.unit) ? 'kg' : article.unit}
				</small>
			</p>
			{isByWeight(article.unit) && (
				<p className="text-muted-foreground text-sm">
					{formatPrice(linePrice(article.price, 0.25))} les 250 g
				</p>
			)}
			{reference && (
				<p className="text-muted-foreground text-sm">
					{formatPrice(reference.price)} / {reference.unit}
				</p>
			)}
		</div>
	);
}

export function ProductImage({
	article,
	fallback,
	preload = false,
}: {
	article: ArticleGetDto;
	fallback?: string | null;
	preload?: boolean;
}) {
	const image = imageUrl(article.image);
	const generic = image === '/images/no-img.png';
	const src = generic ? imageUrl(fallback) : image;
	return (
		<div className="relative aspect-[5/4] rounded-lg bg-card overflow-hidden">
			<ShopImage
				src={src}
				preload={preload}
				alt={generic ? '' : article.name}
				fill
				sizes="(max-width: 640px) 90vw, (max-width: 1000px) 47vw, 32vw"
				className={
					generic ? 'object-cover object-[center_90%]' : 'object-cover'
				}
			/>
			{generic && (
				<span className="absolute bottom-2 left-2 text-xs text-white bg-black/75 rounded px-2 py-1">
					Rayon {article.categoryName}
				</span>
			)}
		</div>
	);
}

export function ProductCard({
	preload = false,
	article,
	fallback,
}: {
	article: ArticleGetDto;
	fallback?: string | null;
	preload?: boolean;
}) {
	return (
		<article className="flex flex-col gap-3">
			<Link href={productHref(article.id)} className="group">
				<ProductImage
					preload={preload}
					article={article}
					fallback={fallback}
				/>
				<h2 className="mt-4 font-bold text-xl group-hover:text-accent">
					{article.name}
				</h2>
			</Link>
			<p className="whitespace-pre-line text-sm text-muted-foreground leading-relaxed break-words">
				{article.description}
			</p>
			<div className="mt-auto flex flex-wrap items-center justify-between gap-2">
				<Price article={article} />
				<AddToCart article={article} />
			</div>
		</article>
	);
}

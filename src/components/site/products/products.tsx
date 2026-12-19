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
	compact = false,
}: {
	article: ArticleGetDto;
	fallback?: string | null;
	preload?: boolean;
	compact?: boolean;
}) {
	const image = imageUrl(article.image);
	const generic = image === '/images/no-img.png';
	const src = generic ? imageUrl(fallback) : image;
	return (
		<div
			className={
				'rounded-lg bg-card overflow-hidden ' +
				(compact
					? 'absolute top-4 left-0 size-20 min-[375px]:size-24 sm:relative sm:top-auto sm:size-auto sm:aspect-[5/4]'
					: 'relative aspect-[2/1] max-h-56 self-start md:max-h-none md:aspect-[5/4]')
			}>
			<ShopImage
				src={src}
				preload={preload}
				alt={generic ? '' : article.name}
				fill
				sizes={
					compact
						? '(max-width: 639px) 96px, (max-width: 1023px) 45vw, 30vw'
						: '(max-width: 767px) 92vw, 44vw'
				}
				className={
					generic ? 'object-cover object-[center_90%]' : 'object-cover'
				}
			/>
			{generic && (
				<span
					className={
						'absolute bottom-2 left-2 text-xs text-white bg-black/75 rounded px-2 py-1 ' +
						(compact ? 'hidden sm:inline' : '')
					}>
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
		<article className="relative flex min-w-0 flex-col gap-2 border-t py-4 pl-24 min-[375px]:pl-28 sm:gap-3 sm:border-none sm:p-0">
			<Link href={productHref(article.id)} className="group">
				<ProductImage
					compact
					preload={preload}
					article={article}
					fallback={fallback}
				/>
				<h2 className="break-words font-bold text-lg leading-tight sm:mt-4 sm:text-xl group-hover:text-accent">
					{article.name}
				</h2>
			</Link>
			<p className="hidden sm:block whitespace-pre-line text-sm text-muted-foreground leading-relaxed break-words">
				{article.description}
			</p>
			<div className="mt-auto flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
				<Price article={article} />
				<AddToCart article={article} />
			</div>
		</article>
	);
}

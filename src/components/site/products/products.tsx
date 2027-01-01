import { isByWeight, isWholeBird, linePrice } from '@/lib/quantities';
import {
	imageUrl,
	isPhotoPending,
	productHref,
	unitPrice,
} from '@/lib/catalogue';
import { Brand } from '@/components/brand';
import { formatPrice } from '@/lib/reservation';
import { type ArticleGetDto } from '@/types/article';
import { ShopImage } from '@/components/site/shop-image';
import { PriceMark } from '@/components/site/price-mark';
import { hasShopPrice } from '@/lib/shop-prices';
import Link from 'next/link';
import { AddToCart } from './product-card';

export function Price({ article }: { article: ArticleGetDto }) {
	const reference = unitPrice(article.price, article.unit);
	return (
		<div data-nosnippet="">
			<p className="text-xs text-muted-foreground">
				{hasShopPrice(article) ? 'Prix TTC' : 'Prix indicatif TTC'}
			</p>
			<p className="font-bold text-lg">
				{formatPrice(article.price)}
				<PriceMark article={article} />{' '}
				<small className="text-sm font-normal text-muted-foreground">
					/ {article.unit === '100g' ? '100 g' : article.unit}
				</small>
			</p>
			{isWholeBird(article.name, article.unit) ? (
				<p className="text-muted-foreground text-sm">
					Poids total · 1 kg minimum par volaille
				</p>
			) : (
				isByWeight(article.unit) && (
					<p className="text-muted-foreground text-sm">
						{formatPrice(linePrice(article.price, 0.25))} les 250 g
					</p>
				)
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
	preload = false,
	compact = false,
}: {
	article: ArticleGetDto;
	preload?: boolean;
	compact?: boolean;
}) {
	const image = imageUrl(article.image);
	const frame =
		'rounded-lg bg-card overflow-hidden ' +
		(compact
			? 'absolute top-4 left-0 size-20 min-[375px]:size-24 sm:relative sm:top-auto sm:size-auto sm:aspect-[5/4]'
			: 'relative aspect-[2/1] max-h-56 self-start md:max-h-none md:aspect-[5/4]');
	if (isPhotoPending(image)) {
		return (
			<div className={frame}>
				<div
					className={
						'absolute inset-0 flex flex-col items-center justify-center rounded-lg bg-[#1c1b19] text-[#ded6cb] ring-1 ring-inset ring-white/10 ' +
						(compact
							? 'gap-2 text-[11px] sm:gap-4 sm:text-sm'
							: 'gap-4 text-sm md:gap-6 md:text-base')
					}>
					<span className="flex w-4/5 justify-center sm:w-3/5">
						<Brand />
					</span>
					<span>Photo à venir</span>
				</div>
			</div>
		);
	}
	return (
		<div className={frame}>
			<ShopImage
				src={image}
				preload={preload}
				alt={article.name}
				fill
				sizes={
					compact
						? '(max-width: 639px) 96px, (max-width: 1023px) 45vw, 30vw'
						: '(max-width: 767px) 92vw, 44vw'
				}
				className={
					image === '/images/dessous-palette-cru.webp'
						? 'object-contain bg-white'
						: 'object-cover'
				}
			/>
		</div>
	);
}

export function ProductCard({
	preload = false,
	article,
}: {
	article: ArticleGetDto;
	preload?: boolean;
}) {
	return (
		<article className="relative flex min-w-0 flex-col gap-2 border-t py-4 pl-24 min-[375px]:pl-28 sm:gap-3 sm:border-none sm:p-0">
			<Link href={productHref(article.id)} className="group">
				<ProductImage compact preload={preload} article={article} />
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

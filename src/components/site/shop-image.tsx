'use client';

import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';
import { imageUrl } from '@/lib/catalogue';

// Une ressource distante peut avoir été supprimée indépendamment du catalogue.
export function ShopImage({
	src,
	alt,
	...props
}: Omit<ImageProps, 'src'> & { src: string }) {
	const [failed, setFailed] = useState('');
	const url = imageUrl(src);
	if (url === '/images/no-img.png' || failed === url) {
		return (
			<Image
				{...props}
				src="/images/logo_bmarket.png"
				alt=""
				className={
					props.fill
						? 'bg-[#1c1b19] object-contain p-[12%] opacity-75'
						: props.className
				}
			/>
		);
	}
	return (
		<Image
			{...props}
			alt={alt}
			src={url}
			className={
				url.endsWith('-inac.webp')
					? (props.className ?? '') + ' !object-contain bg-white'
					: props.className
			}
			onError={() => setFailed(url)}
		/>
	);
}

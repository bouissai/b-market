import Image from 'next/image';

export function Brand({ ink = false }: { ink?: boolean }) {
	return (
		<Image
			src={ink ? '/images/b-market-encre.svg' : '/images/b-market.svg'}
			width={366}
			height={100}
			alt="B Market · Boucherie Bouissa"
			className="shop-logo"
			unoptimized
			loading="eager"
		/>
	);
}

import {
	ArrowRight,
	Clock3,
	MapPin,
	Navigation,
	ShoppingBag,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { BUSINESS_INFO, MAP_LINK } from '@/lib/site-seo';
import { OPEN_DAYS } from '@/lib/opening-hours';
import { OpeningStatus } from '../opening-status';

export function HeroSection() {
	return (
		<>
			<section className="butcher-hero">
				<Image
					src="/images/cote-de-boeuf.webp"
					alt=""
					fill
					preload
					sizes="100vw"
					quality={85}
					className="object-cover"
				/>
				<div className="shop-width relative">
					<div className="hero-location">
						<MapPin size={17} aria-hidden />
						Près de Grenoble · Isère
					</div>
					<h1>
						Boucherie Bouissa
						<br />
						<span>à Fontaine</span>
					</h1>
					<p>
						Chez B Market, Hassan Bouissa et son équipe préparent vos
						viandes halal à la demande. Nos viandes fraîches sont
						françaises et locales.
					</p>
					<div className="flex flex-wrap gap-3 sm:gap-4">
						<Link className="shop-button" href="/products">
							Nos produits <ArrowRight size={19} aria-hidden />
						</Link>
						<a
							className="shop-button outline-button"
							href={MAP_LINK}
							target="_blank"
							rel="noopener noreferrer">
							<Navigation size={17} aria-hidden />
							Nous trouver
						</a>
					</div>
				</div>
			</section>
			<div className="shop-strip">
				<div className="shop-width">
					<Link href="/contact#horaires">
						<Clock3 aria-hidden />
						<div>
							<strong>
								<OpeningStatus initial={new Date().toISOString()} />
							</strong>
							<span>{OPEN_DAYS}</span>
						</div>
					</Link>
					<a href={MAP_LINK} target="_blank" rel="noopener noreferrer">
						<MapPin aria-hidden />
						<div>
							<strong>{BUSINESS_INFO.streetAddress}</strong>
							<span>38600 Fontaine</span>
						</div>
					</a>
					<Link href="/faq#retrait">
						<ShoppingBag aria-hidden />
						<div>
							<strong>Réservation en ligne</strong>
							<span>Sur autorisation au comptoir</span>
						</div>
					</Link>
				</div>
			</div>
		</>
	);
}

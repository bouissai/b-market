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
						Fontaine, près de Grenoble
					</div>
					<h1>
						Votre boucherie
						<br />
						halal artisanale
					</h1>
					<p>
						Viandes fraîches, découpes sur mesure et préparations maison.
						Réservez en ligne et retirez vos produits chez B Market.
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
							<span>Du mardi au dimanche</span>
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
							<strong>Click &amp; Collect</strong>
							<span>Retrait et paiement en boutique</span>
						</div>
					</Link>
				</div>
			</div>
		</>
	);
}

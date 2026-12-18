import { Brand } from '@/components/brand';
import { HOURS_LABEL, OPEN_DAYS, CLOSED_DAY } from '@/lib/opening-hours';
import {
	BUSINESS_INFO,
	MAP_LINK,
	PHONE_LINK,
	SOCIAL_LINKS,
} from '@/lib/site-seo';
import { Facebook, Instagram } from 'lucide-react';
import Link from 'next/link';

export function FooterSite() {
	return (
		<footer className="bg-card border-t text-sm text-muted-foreground">
			<div className="shop-width">
				<div className="grid gap-8 md:grid-cols-3 py-12 leading-loose">
					<div className="grid justify-items-start">
						<Link href="/" className="mb-3">
							<Brand />
						</Link>
						<a href={MAP_LINK} rel="noreferrer" target="_blank">
							{BUSINESS_INFO.address}
						</a>
						<a href={PHONE_LINK}>{BUSINESS_INFO.phone}</a>
						<a href={'mailto:' + BUSINESS_INFO.email}>
							{BUSINESS_INFO.email}
						</a>
					</div>
					<div>
						<strong className="text-foreground text-lg">
							Horaires de la boutique
						</strong>
						<p>
							{OPEN_DAYS}
							<br />
							{HOURS_LABEL}
						</p>
						<p>
							{CLOSED_DAY}.{' '}
							<Link href="/contact#horaires" className="underline">
								Cette semaine
							</Link>
						</p>
					</div>
					<div>
						<strong className="text-foreground text-lg">
							À votre service
						</strong>
						<div className="flex flex-col items-start">
							<Link href="/faq">Questions fréquentes</Link>
							<Link href="/contact">Nous contacter</Link>
						</div>
						<div className="flex items-center gap-5 mt-3">
							<a
								href={SOCIAL_LINKS[0]}
								rel="noreferrer"
								aria-label="Instagram">
								<Instagram size={20} />
							</a>
							<a
								href={SOCIAL_LINKS[1]}
								rel="noreferrer"
								aria-label="Facebook">
								<Facebook size={20} />
							</a>
							<a href={MAP_LINK} rel="noreferrer" target="_blank">
								Avis sur Google
							</a>
						</div>
					</div>
				</div>
				<div className="flex flex-wrap gap-x-6 gap-y-4 py-6 border-t">
					<span className="mr-auto">
						© {new Date().getFullYear()} B Market
					</span>
					<Link href="/mentions-legales">Mentions légales</Link>
					<Link href="/cgv">Conditions de réservation et de vente</Link>
					<Link href="/politique-confidentialite">
						Confidentialité et cookies
					</Link>
				</div>
			</div>
		</footer>
	);
}

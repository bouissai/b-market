import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { HeroSection } from '@/components/site/landingPage/hero-section';
import { ShopImage } from '@/components/site/shop-image';
import { StructuredData } from '@/components/site/structured-data';
import { localBusiness, pageMetadata, website } from '@/lib/site-seo';
import { prisma } from '@/lib/prisma';
import { categoryHref, imageUrl } from '@/lib/catalogue';

export const metadata = pageMetadata(
	'/',
	'Boucherie Bouissa à Fontaine · Viandes halal près de Grenoble',
	'B Market, boucherie halal de Hassan Bouissa au 39 bis avenue du Vercors à Fontaine. Bœuf, agneau, veau, poulet et épices. Retrait en boutique.',
);

export default async function Home() {
	const categories = await prisma.category
		.findMany({
			where: { featured: true, articles: { some: { archivedAt: null } } },
			orderBy: { name: 'asc' },
			take: 5,
			select: { id: true, name: true, image: true },
		})
		.catch(() => {
			console.error('Rayons indisponibles.');
			return [];
		});
	return (
		<>
			<StructuredData data={localBusiness} />
			<StructuredData data={website} />
			<HeroSection />
			{categories.length > 0 && (
				<section
					className="shop-width departments"
					aria-labelledby="rayons">
					<div className="flex items-center justify-between gap-2 mb-7">
						<h2 id="rayons" className="shop-heading">
							Nos rayons
						</h2>
						<Link className="shop-link" href="/products">
							Tous les produits <ArrowRight size={18} aria-hidden />
						</Link>
					</div>
					<div className="cuts-grid">
						{categories.map(category => (
							<Link
								key={category.id}
								href={categoryHref(category.name)}
								className="cut">
								<ShopImage
									alt=""
									src={imageUrl(category.image)}
									fill
									sizes="(max-width: 760px) 48vw, 33vw"
									className="object-cover"
								/>
								<span>
									{category.name.replace(/boeuf/i, 'Bœuf')}
									<ArrowUpRight size={22} aria-hidden />
								</span>
							</Link>
						))}
					</div>
				</section>
			)}
			<section className="shop-width chef-feature">
				<div className="relative overflow-hidden rounded-lg aspect-[4/3]">
					<Image
						src="/images/comptoir-bouissa.webp"
						alt="Pièces de viande dans la vitrine de la boucherie Bouissa à Fontaine"
						fill
						sizes="(min-width:768px) 48vw, 92vw"
						className="object-cover"
					/>
				</div>
				<div>
					<h2 className="shop-heading">
						Au comptoir de la boucherie Bouissa
					</h2>
					<p>
						Au 39 bis avenue du Vercors, à Fontaine, on vous conseille
						selon votre menu. Une épaule d’agneau à partager, un rôti à
						ficeler ou des brochettes pour toute la famille ?
						Indiquez-nous le nombre de convives et le mode de cuisson
						prévu.
					</p>
					<Link className="shop-link" href="/recipes">
						Parcourir les recettes <ArrowRight size={18} aria-hidden />
					</Link>
					<p>
						Pour un mariage ou un repas d’entreprise, indiquez-nous le
						nombre de convives et la date de votre réception.
					</p>
					<Link className="shop-link" href="/events#contact">
						Demander un devis <ArrowRight size={18} aria-hidden />
					</Link>
				</div>
			</section>
		</>
	);
}

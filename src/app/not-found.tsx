import Link from 'next/link';

export default function MissingPage() {
	return (
		<main className="shop-width py-24 space-y-6">
			<h1 className="shop-heading">Page introuvable</h1>
			<p>
				Le produit ou la page que vous cherchez n’est plus disponible à
				cette adresse.
			</p>
			<div className="flex flex-wrap gap-5">
				<Link className="shop-button" href="/products">
					Nos produits
				</Link>
				<Link className="shop-link" href="/">
					Retour à l’accueil
				</Link>
			</div>
		</main>
	);
}

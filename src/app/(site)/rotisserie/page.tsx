import { pageMetadata } from '@/lib/site-seo';
import { RoastShop } from '@/components/rotisserie/shop';
export const metadata = pageMetadata(
	'/rotisserie',
	'Poulet rôti à Fontaine · Rôtisserie du jour',
	'Poulets rôtis le jeudi et le dimanche selon les fournées de la boucherie Bouissa à Fontaine. Vérifiez le stock du jour et réservez votre retrait.',
	'/images/comptoir-bouissa.webp',
);
export default function Page() {
	return <RoastShop />;
}

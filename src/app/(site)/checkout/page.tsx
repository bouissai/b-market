import type { Metadata } from 'next';
import Checkout from '@/components/site/checkout/checkout';

export const metadata: Metadata = {
	title: 'Ma réservation',
	robots: { index: false, follow: false },
};

export default function CheckoutPage() {
	return <Checkout />;
}

import '@/app/globals.css';
import '@fontsource-variable/manrope';
import '@fontsource/barlow-condensed/latin-700.css';
import { Toaster } from '@/components/ui/toaster';
import { BUSINESS_INFO, SITE_URL } from '@/lib/site-seo';
import type { Metadata } from 'next';
import { SessionProvider } from 'next-auth/react';
import { NuqsAdapter } from 'nuqs/adapters/next/app';

// Le nonce CSP doit correspondre à la requête, y compris sur les pages sans données.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
	metadataBase: new URL(SITE_URL),
	applicationName: BUSINESS_INFO.name,
	icons: {
		apple: [
			{
				url: '/apple-touch-icon.png?v=bouissa',
				sizes: '180x180',
				type: 'image/png',
			},
		],
	},
	title: {
		default: 'B Market · Boucherie Bouissa à Fontaine près de Grenoble',
		template: '%s | B Market',
	},
	publisher: BUSINESS_INFO.legalName,
};

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<html lang="fr" className="dark" suppressHydrationWarning>
			<body className="font-sans antialiased">
				<Toaster />
				<SessionProvider refetchOnWindowFocus={false} refetchInterval={0}>
					<NuqsAdapter>{children}</NuqsAdapter>
				</SessionProvider>
			</body>
		</html>
	);
}

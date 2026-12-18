import { headers } from 'next/headers';
import { ThemeProvider as NextThemesProvider } from 'next-themes';

export async function ThemeProvider({
	children,
	forcedTheme,
}: {
	children: React.ReactNode;
	forcedTheme?: 'light' | 'dark';
}) {
	const nonce = (await headers()).get('x-nonce') ?? undefined;
	return (
		<NextThemesProvider
			nonce={nonce}
			attribute="class"
			forcedTheme={forcedTheme}>
			{children}
		</NextThemesProvider>
	);
}

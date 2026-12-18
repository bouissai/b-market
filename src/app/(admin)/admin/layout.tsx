import { headers } from 'next/headers';
import { loginLink } from '@/lib/login-target';
import { redirect } from 'next/navigation';
import { AdminNavBar } from '@/components/admin/adminNavBar/adminNavBar';
import { ThemeProvider } from '@/components/theme-provider';
import { auth } from '@/lib/auth';

export const metadata = {
	title: 'Administration · Boucherie Bouissa',
	robots: { index: false, follow: false },
};

export default async function AdminLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const session = await auth();
	if (!session?.user)
		redirect(loginLink((await headers()).get('x-bmarket-path')));
	if (!session.user.isAdmin) redirect('/');

	return (
		<ThemeProvider forcedTheme="light">
			<AdminNavBar>{children}</AdminNavBar>
		</ThemeProvider>
	);
}

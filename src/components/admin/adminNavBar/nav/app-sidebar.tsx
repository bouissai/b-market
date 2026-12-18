'use client';

import { useSession, signOut } from 'next-auth/react';
import {
	Beef,
	ChartBarStacked,
	ChefHat,
	Home,
	LogOutIcon,
	ShoppingBag,
	User,
} from 'lucide-react';
import { NavMain } from '@/components/admin/adminNavBar/nav/nav-main';
import { Brand } from '@/components/brand';
import Link from 'next/link';
import { NavUser } from '@/components/admin/adminNavBar/nav/nav-user';
import { Button } from '@/components/ui/button';
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
	SidebarRail,
} from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';

export function AppSidebar({ ...props }) {
	const { data: session } = useSession();

	const handleSignOut = async () => {
		await signOut({ callbackUrl: '/' });
	};

	const user = {
		name: session?.user?.name ?? 'Invité',
		email: session?.user?.email ?? 'Non connecté',
		avatar: session?.user?.image ?? '',
	};

	const navItems = [
		{
			title: 'Tableau de bord',
			url: '/admin',
			icon: Home,
		},
		{ title: 'Commandes', url: '/admin/orders', icon: ShoppingBag },
		{
			title: 'Produits',
			url: '/admin/article',
			icon: Beef,
		},
		{
			title: 'Recettes',
			url: '/admin/recipes',
			icon: ChefHat,
		},
		{
			title: 'Rayons',
			url: '/admin/category',
			icon: ChartBarStacked,
		},

		{
			title: 'Clients et comptes',
			url: '/admin/users',
			icon: User,
		},
	];

	return (
		<Sidebar
			variant="inset"
			collapsible="offcanvas"
			className="print:hidden"
			{...props}>
			<SidebarHeader>
				<Link
					href="/"
					className="p-3 block"
					aria-label="Voir le site B Market">
					<Brand ink />
				</Link>
			</SidebarHeader>
			<Separator />

			<SidebarContent>
				<NavMain items={navItems} />
			</SidebarContent>
			<SidebarFooter>
				<NavUser user={user} />
				<Button onClick={handleSignOut}>
					<LogOutIcon />
					Déconnexion
				</Button>
			</SidebarFooter>
			<SidebarRail />
		</Sidebar>
	);
}

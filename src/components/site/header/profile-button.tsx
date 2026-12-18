'use client';

import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuthStore } from '@/store/useAuthStore';
import { LogOut, UserRound } from 'lucide-react';
import { useSession } from 'next-auth/react';

export const ProfileButton = ({ goTo }: { goTo: (href: string) => void }) => {
	const { data: session } = useSession();
	const signOut = useAuthStore(state => state.signOut);
	const user = session?.user;

	if (!user) {
		return (
			<Button
				size="icon"
				variant="ghost"
				onClick={() => goTo('/auth')}
				aria-label="Se connecter">
				<UserRound aria-hidden="true" />
			</Button>
		);
	}
	const initials = [user.firstname, user.lastname]
		.map(name => name.charAt(0))
		.join('')
		.toLocaleUpperCase('fr-FR');

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				className="rounded-full text-sm font-bold focus-visible:ring-2 focus-visible:ring-ring"
				aria-label="Ouvrir le menu du compte">
				{initials || <UserRound aria-hidden="true" />}
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem onClick={() => goTo('/order-history')}>
					Mes réservations
				</DropdownMenuItem>
				<DropdownMenuItem onClick={() => goTo('/account-infos')}>
					Mes informations personnelles
				</DropdownMenuItem>
				{user.isAdmin && (
					<DropdownMenuItem onClick={() => goTo('/admin')}>
						Administration
					</DropdownMenuItem>
				)}
				<DropdownMenuItem onClick={() => signOut()}>
					<LogOut aria-hidden="true" className="mr-2 h-4 w-4" />
					Se déconnecter
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
};

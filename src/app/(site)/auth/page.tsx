'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import SignIn from '@/components/auth/sign-in';
import SignUp from '@/components/auth/sign-up';
import { loginTarget } from '@/lib/login-target';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

export default function Auth() {
	const { data: session } = useSession();
	const router = useRouter();
	const target = useSearchParams().get('retour');
	useEffect(() => {
		if (!session?.user) return;
		router.replace(loginTarget(target, !!session.user.isAdmin));
	}, [session, router, target]);

	return (
		<div className="mx-auto max-w-lg px-5 py-8 sm:py-14">
			<h1 className="mb-5 text-3xl font-semibold">Mon compte</h1>
			{target === '/checkout' && (
				<p className="mb-5 text-muted-foreground">
					Votre panier est conservé. Connectez-vous pour le retrouver. La
					réservation en ligne nécessite une activation par la boutique.
				</p>
			)}
			<Tabs defaultValue="sign-in">
				<TabsList
					className="grid h-auto w-full grid-cols-2 bg-input"
					aria-label="Accès au compte">
					<TabsTrigger
						className="py-2.5 text-foreground/90 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
						value="sign-in">
						Connexion
					</TabsTrigger>
					<TabsTrigger
						className="py-2.5 text-foreground/90 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
						value="sign-up">
						Inscription
					</TabsTrigger>
				</TabsList>
				<TabsContent value="sign-in">
					<SignIn />
				</TabsContent>
				<TabsContent value="sign-up">
					<SignUp fromCart={target === '/checkout'} />
				</TabsContent>
			</Tabs>
		</div>
	);
}

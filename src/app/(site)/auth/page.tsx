'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import SignIn from '@/components/auth/sign-in';
import SignUp from '@/components/auth/sign-up';
import { loginTarget } from '@/lib/login-target';
import Link from 'next/link';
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
		<div className="mx-auto max-w-lg px-5 py-5 sm:py-14">
			<h1 className="mb-3 text-3xl font-semibold sm:mb-5">Mon compte</h1>
			{target === '/checkout' && (
				<p className="mb-3 text-muted-foreground sm:mb-5">
					Votre panier est conservé.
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
					{(target === '/checkout' || target === '/rotisserie') && (
						<p className="pt-3 text-sm leading-relaxed text-foreground/80">
							Réservation sur autorisation au comptoir.{' '}
							<Link
								href="/faq#retrait"
								className="whitespace-nowrap text-accent underline">
								Comment l’obtenir ?
							</Link>
						</p>
					)}
					<SignIn />
				</TabsContent>
				<TabsContent value="sign-up">
					<SignUp fromCart={target === '/checkout'} />
				</TabsContent>
			</Tabs>
		</div>
	);
}

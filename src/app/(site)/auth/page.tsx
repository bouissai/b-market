'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import SignIn from '@/components/auth/sign-in';
import SignUp from '@/components/auth/sign-up';
import { useAuthStore } from '@/store/useAuthStore';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Auth() {
	const { data: session } = useSession();
	const router = useRouter();
	useEffect(() => {
		if (!session?.user) return;
		const { redirectPath, setRedirectPath } = useAuthStore.getState();
		setRedirectPath(null);
		router.replace(
			redirectPath === '/checkout' ? '/checkout' : '/account-infos',
		);
	}, [session, router]);

	return (
		<div className="mx-auto max-w-lg px-5 py-20">
			<h1 className="mb-6 text-3xl font-semibold">Mon compte</h1>
			<Tabs defaultValue="sign-in">
				<TabsList className="grid h-auto w-full grid-cols-2">
					<TabsTrigger
						className="py-2 text-foreground/80 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
						value="sign-in">
						Connexion
					</TabsTrigger>
					<TabsTrigger
						className="py-2 text-foreground/80 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
						value="sign-up">
						Inscription
					</TabsTrigger>
				</TabsList>
				<TabsContent value="sign-in">
					<SignIn />
				</TabsContent>
				<TabsContent value="sign-up">
					<SignUp />
				</TabsContent>
			</Tabs>
		</div>
	);
}

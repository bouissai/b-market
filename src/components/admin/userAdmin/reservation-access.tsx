'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Check, LockKeyhole } from 'lucide-react';
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { useUserStore } from '@/store/useUserStore';
import type { User } from '@/types/user';

export function ActivationHelp() {
	return (
		<p className="text-sm leading-6 text-stone-700">
			Pour activer son compte, le client ouvre le lien reçu par e-mail. Pour
			obtenir un nouveau lien, il peut choisir « Mot de passe oublié ou
			compte à activer ? » sur la page de connexion. Actualisez ensuite cette
			page.
		</p>
	);
}

export function ReservationAccess({ user }: { user: User }) {
	const { data: session, update } = useSession();
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [refreshing, startTransition] = useTransition();
	const [issue, setIssue] = useState('');
	const replaceUser = useUserStore(state => state.replaceUser);
	const self = session?.user.id === user.id;
	if (!user.emailVerified && !user.canReserve)
		return (
			<span className="text-sm font-semibold text-amber-900">
				Compte à activer
			</span>
		);

	const grant = !user.canReserve;
	const name = user.firstname + ' ' + user.lastname;
	const label = grant ? 'Autoriser' : 'Retirer l’accès';

	async function save() {
		if (busy) return;
		setBusy(true);
		setIssue('');
		try {
			const response = await fetch(
				'/api/users/' + encodeURIComponent(user.id),
				{
					method: 'PATCH',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						canReserve: grant,
						expectedVersion: user.updatedAt,
					}),
				},
			);
			const result = await response.json();
			if (!response.ok) {
				setIssue(
					result.message || 'Actualisez la fiche avant de réessayer.',
				);
				return;
			}
			replaceUser(result);
			setOpen(false);
			startTransition(() => router.refresh());
			if (self) void update();
			toast({
				title: grant
					? 'Réservation en ligne autorisée'
					: 'Autorisation retirée',
				description: name,
			});
		} catch {
			setIssue(
				'Connexion interrompue. Actualisez la fiche pour vérifier l’accès.',
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className="flex items-center flex-wrap gap-3">
			{grant ? (
				<span className="flex gap-1.5 items-center text-sm text-stone-700">
					<LockKeyhole size={15} aria-hidden /> Accès fermé
				</span>
			) : (
				<span className="flex gap-1.5 items-center text-sm font-bold text-emerald-800">
					<Check size={17} aria-hidden /> Accès autorisé
				</span>
			)}
			{(!user.isAdmin || self) && (
				<AlertDialog
					open={open}
					onOpenChange={next => {
						if (busy) return;
						setIssue('');
						setOpen(next);
					}}>
					<AlertDialogTrigger asChild>
						<Button
							disabled={refreshing}
							aria-label={label + ' pour ' + name}
							className="min-h-10 px-3"
							variant={grant ? 'default' : 'outline'}>
							{label}
						</Button>
					</AlertDialogTrigger>
					<AlertDialogContent className="max-h-[94dvh] overflow-y-auto">
						<AlertDialogHeader>
							<AlertDialogTitle>
								{grant
									? 'Autoriser les réservations en ligne ?'
									: 'Retirer l’accès aux réservations en ligne ?'}
							</AlertDialogTitle>
							<AlertDialogDescription>
								{grant
									? 'Vérifiez ces coordonnées avec le client. Il pourra ensuite réserver depuis ce compte.'
									: 'Le client pourra toujours consulter ses réservations et répondre aux propositions en cours.'}
							</AlertDialogDescription>
						</AlertDialogHeader>
						<div className="break-words border-y py-4">
							<strong>{name}</strong>
							<p>{user.email}</p>
							{user.phone && <p>{user.phone}</p>}
						</div>
						{issue && (
							<p role="alert" className="text-sm text-red-800">
								{issue}
							</p>
						)}
						<AlertDialogFooter>
							<AlertDialogCancel disabled={busy}>
								Annuler
							</AlertDialogCancel>
							<Button disabled={busy} onClick={save}>
								{busy ? 'Enregistrement…' : label}
							</Button>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			)}
		</div>
	);
}

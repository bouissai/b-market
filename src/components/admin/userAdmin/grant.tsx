'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { ShieldPlus, ShieldMinus, KeyRound } from 'lucide-react';
import {
	Dialog,
	DialogContent,
	DialogTitle,
	DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import type { User } from '@/types/user';
import { useUserStore } from '@/store/useUserStore';

type Policy = {
	owner: boolean;
	ownerId: string | null;
	actorId: string;
	version: number;
};
export function useGrantPolicy() {
	const [policy, setPolicy] = useState<Policy>();
	useEffect(() => {
		const abort = new AbortController();
		fetch('/api/admin/grants', { signal: abort.signal, cache: 'no-store' })
			.then(async r => {
				if (r.ok) setPolicy(await r.json());
			})
			.catch(() => {});
		return () => abort.abort();
	}, []);
	return { policy, setPolicy };
}
export function Grant({
	user,
	policy,
	onChange,
}: {
	user?: User;
	policy: Policy;
	onChange: (p: Policy) => void;
}) {
	const replace = useUserStore(s => s.replaceUser);
	const [open, setOpen] = useState(false),
		[busy, setBusy] = useState(false),
		[error, setError] = useState('');
	const revoke = user?.isAdmin;
	const label = revoke
		? 'Retirer les droits admin'
		: user
			? 'Nommer administrateur'
			: policy.version
				? 'Modifier le mot de passe d’attribution'
				: 'Définir le mot de passe d’attribution';
	async function submit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		if (busy) return;
		const data = new FormData(e.currentTarget);
		const password = data.get('password');
		if (!user && password !== data.get('repeat')) {
			setError('Les deux mots de passe diffèrent.');
			return;
		}
		setBusy(true);
		setError('');
		try {
			const r = await fetch('/api/admin/grants', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(
					user
						? {
								action: revoke ? 'revoke' : 'grant',
								target: user.id,
								expectedVersion: user.updatedAt,
								password,
							}
						: {
								action: 'configure',
								version: policy.version,
								personal: data.get('personal'),
								password,
							},
				),
			});
			const body = await r.json();
			if (!r.ok) {
				setError(body.message);
				return;
			}
			setOpen(false);
			if (user) replace(body);
			else onChange({ ...policy, version: body.version });
			toast({
				title: revoke
					? 'Droits administrateur retirés'
					: user
						? 'Droits administrateur accordés'
						: 'Mot de passe d’attribution enregistré',
				description: revoke
					? 'Les sessions ont été fermées. Le compte client est conservé.'
					: user
						? 'La personne doit se reconnecter.'
						: 'Le nouveau mot de passe est actif.',
			});
		} catch {
			setError('Vérifiez la connexion puis actualisez les comptes.');
		} finally {
			setBusy(false);
		}
	}
	const field = 'block w-full mt-1 border rounded-md px-3 h-11 text-base';
	return (
		<>
			<button
				type="button"
				className="inline-flex items-center gap-2 min-h-11 text-left text-sm font-bold text-amber-900 hover:underline"
				onClick={() => {
					setError('');
					setOpen(true);
				}}>
				{revoke ? (
					<ShieldMinus size={17} />
				) : user ? (
					<ShieldPlus size={17} />
				) : (
					<KeyRound size={17} />
				)}
				{label}
			</button>
			<Dialog
				open={open}
				onOpenChange={v => {
					if (!busy) setOpen(v);
				}}>
				<DialogContent className="bg-white text-stone-950 max-h-[92dvh] overflow-auto">
					<DialogTitle className="pr-5">{label}</DialogTitle>
					<DialogDescription className="text-stone-700 break-words">
						{user ? (
							<>
								<strong>
									{user.firstname} {user.lastname} · {user.email}
								</strong>{' '}
								{revoke
									? 'perdra immédiatement son accès à l’administration et conservera son compte client et ses commandes.'
									: 'pourra gérer les commandes, les clients, les produits et les droits des autres comptes.'}{' '}
								Ses sessions seront fermées.
							</>
						) : (
							'Seul votre compte peut changer ce mot de passe. Partagez-le uniquement avec les administrateurs autorisés à accorder ou retirer les droits. Minimum 5 caractères.'
						)}
					</DialogDescription>
					<form onSubmit={submit} className="space-y-4 text-sm">
						{!user && (
							<label className="block">
								Votre mot de passe personnel
								<input
									className={field}
									name="personal"
									type="password"
									autoComplete="current-password"
									required
								/>
							</label>
						)}
						<label className="block">
							{user
								? 'Mot de passe d’attribution'
								: 'Nouveau mot de passe d’attribution'}
							<input
								className={field}
								name="password"
								type="password"
								autoComplete="new-password"
								required
								minLength={5}
								maxLength={72}
							/>
						</label>
						{!user && (
							<label className="block">
								Confirmer le nouveau mot de passe
								<input
									className={field}
									name="repeat"
									type="password"
									autoComplete="new-password"
									required
								/>
							</label>
						)}
						{error && (
							<p role="alert" className="bg-red-50 text-red-900 p-3">
								{error}
							</p>
						)}
						<Button
							disabled={busy}
							className="w-full min-h-11"
							type="submit">
							{busy
								? 'Enregistrement…'
								: user
									? revoke
										? 'Confirmer le retrait'
										: 'Confirmer la nomination'
									: 'Enregistrer'}
						</Button>
					</form>
				</DialogContent>
			</Dialog>
		</>
	);
}

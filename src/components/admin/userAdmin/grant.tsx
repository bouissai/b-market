'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { ShieldPlus, KeyRound } from 'lucide-react';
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

type Policy = { owner: boolean; version: number };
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
	const label = user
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
								action: 'grant',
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
				title: user
					? 'Droits administrateur accordés'
					: 'Mot de passe d’attribution enregistré',
				description: user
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
				{user ? <ShieldPlus size={17} /> : <KeyRound size={17} />}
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
								pourra gérer les commandes, les clients, les produits et
								les droits des autres comptes. Ses sessions seront
								fermées.
							</>
						) : (
							'Seul votre compte peut changer ce mot de passe. Partagez-le uniquement avec les administrateurs autorisés à nommer des collègues. Minimum 15 caractères.'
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
								minLength={15}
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
									? 'Confirmer la nomination'
									: 'Enregistrer'}
						</Button>
					</form>
				</DialogContent>
			</Dialog>
		</>
	);
}

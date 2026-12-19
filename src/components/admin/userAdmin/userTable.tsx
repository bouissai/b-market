'use client';

import { Grant, useGrantPolicy } from './grant';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Pencil, Search, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { normalizeWords } from '@/lib/kitchen';
import { accountPhone, type User } from '@/types/user';
import { ActivationHelp, ReservationAccess } from './reservation-access';

interface UserTableProps {
	data: User[];
	loading: boolean;
	onEdit: (user: User) => void;
	onDelete: (user: User) => void;
}

const filters = {
	all: 'Tous',
	admins: 'Administrateurs',
	authorized: 'Autorisés',
	other: 'Sans accès',
	inactive: 'À activer',
};
const pageSize = 15;

export function UserTable({ data, loading, onEdit, onDelete }: UserTableProps) {
	const { policy, setPolicy } = useGrantPolicy();
	const [query, setQuery] = useState('');
	const [filter, setFilter] = useState<keyof typeof filters>('all');
	const [page, setPage] = useState(1);
	const terms = normalizeWords(query).split(' ').filter(Boolean);
	const found = data.filter(user => {
		if (!query.trim()) return true;
		const phone = accountPhone(user.phone);
		const label = [
			user.firstname,
			user.lastname,
			user.email,
			phone,
			phone.replace(/^\+33/, '0'),
		].join(' ');
		if (!terms.length)
			return label.toLowerCase().includes(query.trim().toLowerCase());
		const normalized = normalizeWords(label);
		return terms.every(term => normalized.includes(term));
	});
	const choices = {
		all: found,
		admins: found.filter(user => user.isAdmin),
		authorized: found.filter(user => user.canReserve),
		other: found.filter(user => user.emailVerified && !user.canReserve),
		inactive: found.filter(user => !user.emailVerified),
	};
	const matching = choices[filter];
	const pages = Math.ceil(matching.length / pageSize);
	const current = Math.min(page, pages || 1);
	const visible = matching.slice((current - 1) * pageSize, current * pageSize);

	return (
		<div className="space-y-5">
			{policy && (policy.owner || !policy.version) && (
				<div className="border-b pb-3">
					{policy.owner && <Grant policy={policy} onChange={setPolicy} />}{' '}
					{!policy.version && (
						<p className="text-sm text-stone-700">
							Les changements de rôle sont désactivés tant que le
							propriétaire n’a pas défini le mot de passe d’attribution.
						</p>
					)}
				</div>
			)}
			<div className="flex flex-wrap gap-4 items-center justify-between">
				<label className="flex gap-2 items-center rounded-md border pl-3 bg-white w-full sm:max-w-sm">
					<Search size={18} aria-hidden />
					<input
						type="search"
						autoComplete="off"
						maxLength={254}
						aria-label="Rechercher un client"
						placeholder="Nom, e-mail ou téléphone"
						className="h-11 w-full min-w-0 bg-transparent pr-3 outline-none"
						value={query}
						onChange={event => {
							setPage(1);
							setQuery(event.target.value);
						}}
					/>
				</label>
				<div
					role="group"
					aria-label="Filtrer par accès"
					className="flex flex-wrap gap-1.5">
					{(Object.keys(filters) as (keyof typeof filters)[]).map(key => (
						<button
							type="button"
							key={key}
							aria-pressed={filter === key}
							className="px-3 min-h-10 rounded-md text-sm font-semibold border aria-pressed:bg-stone-900 aria-pressed:text-white"
							onClick={() => {
								setFilter(key);
								setPage(1);
							}}>
							{filters[key]}{' '}
							<span className="ml-1 tabular-nums">
								{choices[key].length}
							</span>
						</button>
					))}
				</div>
			</div>
			{!loading && visible.some(u => !u.emailVerified) && (
				<details className="space-y-2" open={filter === 'inactive'}>
					<summary className="cursor-pointer font-semibold text-sm">
						Comment activer un compte ?
					</summary>
					<ActivationHelp />
				</details>
			)}
			{loading ? (
				<p role="status">Chargement des comptes…</p>
			) : visible.length === 0 ? (
				<p role="status" className="border-y py-10 text-center">
					Aucun compte trouvé.
				</p>
			) : (
				<ul className="border-y divide-y">
					{visible.map(user => (
						<li
							key={user.id}
							className="grid gap-3 items-center py-4 grid-cols-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1fr)_18rem_6rem]">
							<div className="min-w-0 break-words">
								<Link
									className="font-bold hover:underline underline-offset-4"
									href={'/admin/users/' + encodeURIComponent(user.id)}>
									{user.firstname} {user.lastname}{' '}
									<ArrowUpRight
										size={16}
										className="inline"
										aria-hidden
									/>
								</Link>
								{user.isAdmin && (
									<span className="ml-2 text-xs text-stone-600">
										{policy?.ownerId === user.id
											? 'Propriétaire · protégé'
											: 'Administration'}
									</span>
								)}
								<p className="text-sm mt-1">{user.email}</p>
								{user.phone && (
									<p className="text-sm mt-0.5">{user.phone}</p>
								)}
							</div>
							<div className="col-span-2 row-start-2 xl:col-span-1 xl:row-start-auto">
								<ReservationAccess user={user} />
								{policy &&
									policy.version > 0 &&
									user.id !== policy.ownerId &&
									user.id !== policy.actorId &&
									(user.isAdmin || user.emailVerified) && (
										<div>
											<Grant
												policy={policy}
												user={user}
												onChange={setPolicy}
											/>
										</div>
									)}
							</div>
							{!user.isAdmin && (
								<div className="flex gap-1 col-start-2 row-start-1 xl:col-start-auto xl:row-start-auto">
									<Button
										variant="ghost"
										size="icon"
										className="w-11 h-11"
										aria-label={
											'Modifier les coordonnées de ' +
											user.firstname +
											' ' +
											user.lastname
										}
										onClick={() => onEdit(user)}>
										<Pencil aria-hidden />
									</Button>
									<Button
										variant="ghost"
										size="icon"
										className="w-11 h-11"
										aria-label={
											'Supprimer le compte de ' +
											user.firstname +
											' ' +
											user.lastname
										}
										onClick={() => onDelete(user)}>
										<Trash className="text-red-700" aria-hidden />
									</Button>
								</div>
							)}
						</li>
					))}
				</ul>
			)}
			{pages > 1 && (
				<div className="flex justify-center gap-3 items-center text-sm">
					<Button
						variant="outline"
						className="px-3"
						disabled={current === 1}
						onClick={() => setPage(current - 1)}>
						Précédent
					</Button>
					{current} / {pages}
					<Button
						variant="outline"
						className="px-3"
						disabled={current === pages}
						onClick={() => setPage(current + 1)}>
						Suivant
					</Button>
				</div>
			)}
		</div>
	);
}

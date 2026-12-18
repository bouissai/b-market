'use client';

import UserForm from '@/components/admin/userAdmin/userForm';
import { UserTable } from '@/components/admin/userAdmin/userTable';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Plus, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUserStore } from '@/store/useUserStore';
import { UserPost, UserPut } from '@/types/user';
import { useEffect } from 'react';

export default function UserPage() {
	const { toast } = useToast();
	const {
		users,
		loadFailed,
		isLoading,
		selectedUser,
		mode,
		isFormOpen,
		fetchUsers,
		setSelectedUser,
		setIsFormOpen,
		addUser,
		updateUser,
		deleteUser,
	} = useUserStore();

	useEffect(() => {
		fetchUsers();
	}, [fetchUsers]);

	const handleDelete = async () => {
		const success = await deleteUser();
		if (success) {
			toast({
				title: 'Succès',
				description: 'Utilisateur supprimé avec succès',
			});
		} else {
			toast({
				title: 'Suppression impossible',
				description:
					'Un compte administrateur ou associé à des commandes est protégé.',
				variant: 'destructive',
			});
		}
	};

	return (
		<div className="px-4 sm:px-7 lg:px-9 py-7 space-y-6 max-w-[1550px] w-full mx-auto">
			<header className="flex flex-wrap gap-4 items-center justify-between">
				<div>
					<h1 className="text-3xl tracking-tight font-extrabold">
						Clients et comptes
					</h1>
					<p className="text-sm text-stone-700 mt-2">
						Autorisez la réservation en ligne après avoir vérifié
						l’identité du client au comptoir.
					</p>
				</div>
				<div className="flex gap-2 flex-wrap">
					<Button
						variant="outline"
						size="icon"
						className="h-11 w-11"
						onClick={fetchUsers}
						disabled={isLoading}
						aria-label="Actualiser les comptes">
						<RefreshCw aria-hidden />
					</Button>
					<Button
						className="min-h-11"
						onClick={() => {
							setIsFormOpen(true);
							setSelectedUser(null, 'new');
						}}>
						<Plus aria-hidden /> Nouveau client
					</Button>
				</div>
			</header>
			{loadFailed ? (
				<p role="alert">
					Impossible de charger les comptes.{' '}
					<button className="underline" onClick={fetchUsers}>
						Réessayer
					</button>
				</p>
			) : (
				<UserTable
					data={users}
					loading={isLoading}
					onEdit={user => {
						setIsFormOpen(true);
						setSelectedUser(user, 'edit');
					}}
					onDelete={user => setSelectedUser(user, 'delete')}
				/>
			)}

			{isFormOpen && (
				<UserForm
					user={selectedUser}
					onCloseAction={() => setIsFormOpen(false)}
					onSaveAction={async (newUser: UserPut | UserPost) => {
						if (mode === 'edit' && 'id' in newUser) {
							await updateUser(newUser);
						} else {
							await addUser(newUser);
						}
						setIsFormOpen(false);
					}}
				/>
			)}

			<AlertDialog
				open={mode === 'delete'}
				onOpenChange={isOpen => {
					if (!isOpen) setSelectedUser(null, null);
				}}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Supprimer ce compte ?</AlertDialogTitle>
						<AlertDialogDescription className="break-words">
							La suppression du compte de {selectedUser?.firstname}{' '}
							{selectedUser?.lastname} ({selectedUser?.email}) est
							définitive.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel
							onClick={() => setSelectedUser(null, null)}>
							Annuler
						</AlertDialogCancel>
						<AlertDialogAction onClick={handleDelete}>
							Supprimer
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}

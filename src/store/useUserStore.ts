import { User, UserPut, UserPost } from '@/types/user';
import { create } from 'zustand';

interface UserStore {
	users: User[];
	loadFailed: boolean;
	isLoading: boolean;
	isSubmitting: boolean;
	isFormOpen: boolean;
	mode: 'new' | 'edit' | 'delete' | null;
	selectedUser: User | null;
	fetchUsers: () => Promise<void>;
	replaceUser: (user: User) => void;
	setSelectedUser: (
		user: User | null,
		mode: 'new' | 'edit' | 'delete' | null,
	) => void;
	setIsFormOpen: (isOpen: boolean) => void;
	addUser: (user: UserPost) => Promise<void>;
	updateUser: (user: UserPut) => Promise<void>;
	deleteUser: () => Promise<boolean>;
}

export const useUserStore = create<UserStore>((set, get) => ({
	users: [],
	loadFailed: false,
	isLoading: false,
	isSubmitting: false,
	isFormOpen: false,
	mode: null,
	selectedUser: null,

	fetchUsers: async () => {
		set({ isLoading: true, loadFailed: false });
		try {
			const response = await fetch('/api/users');
			if (!response.ok) throw new Error('Accès aux comptes impossible.');
			const data = await response.json();
			set({ users: data, isLoading: false });
		} catch (error) {
			console.error(
				'Erreur lors de la récupération des utilisateurs:',
				error,
			);
			set({ isLoading: false, users: [], loadFailed: true });
		}
	},

	replaceUser: user =>
		set(state => ({
			users: state.users.map(entry => (entry.id === user.id ? user : entry)),
		})),

	setSelectedUser: (user, mode) => {
		set({ selectedUser: user, mode });
	},

	setIsFormOpen: isOpen => set({ isFormOpen: isOpen }),

	addUser: async user => {
		set({ isSubmitting: true });
		try {
			const response = await fetch('/api/users', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(user),
			});
			if (!response.ok)
				throw new Error(
					(await response.json()).message || 'Échec de la demande.',
				);
			await get().fetchUsers();
		} finally {
			set({ isSubmitting: false });
		}
	},

	updateUser: async user => {
		set({ isSubmitting: true });
		try {
			const { firstname, lastname, phone } = user;
			const response = await fetch(`/api/users/${user.id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ firstname, lastname, phone }),
			});
			if (!response.ok)
				throw new Error(
					(await response.json()).message || 'Échec de la demande.',
				);
			await get().fetchUsers();
		} finally {
			set({ isSubmitting: false });
		}
	},

	deleteUser: async () => {
		const { selectedUser } = get();
		if (!selectedUser) return false;

		try {
			const response = await fetch(`/api/users/${selectedUser.id}`, {
				method: 'DELETE',
			});
			if (!response.ok)
				throw new Error(
					(await response.json()).message || 'Échec de la demande.',
				);
			await get().fetchUsers();
			return true;
		} catch (error) {
			console.error(
				'Erreur lors de la suppression de l’utilisateur:',
				error,
			);
			return false;
		}
	},
}));

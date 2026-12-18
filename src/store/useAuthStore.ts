import { signOut } from 'next-auth/react';
import { create } from 'zustand';

interface AuthState {
	signOut: () => Promise<void>;
	redirectPath: string | null;
	setRedirectPath: (path: string | null) => void;
}

export const useAuthStore = create<AuthState>(set => ({
	redirectPath: null,
	setRedirectPath: path => set({ redirectPath: path }),
	signOut: async () => {
		set({ redirectPath: null });
		await signOut({ redirectTo: '/' });
	},
}));

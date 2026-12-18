import { signOut } from 'next-auth/react';
import { create } from 'zustand';

interface AuthState {
	signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>(() => ({
	signOut: async () => {
		await signOut({ redirectTo: '/' });
	},
}));

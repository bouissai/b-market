// store/usePromoCodeStore.ts
import { create } from 'zustand';
import { toast } from '@/hooks/use-toast';
import { PromoCodeGetDTO } from '@/types/promo-code';

interface PromoCodeState {
	allPromoCodes: PromoCodeGetDTO[];
	isLoading: boolean;
	error: string | null;

	fetchAllPromoCodes: () => Promise<void>;
}

export const usePromoCodeStore = create<PromoCodeState>(set => ({
	allPromoCodes: [],
	isLoading: false,
	error: null,

	fetchAllPromoCodes: async () => {
		set({ isLoading: true, error: null });

		try {
			const response = await fetch('/api/promo-codes');
			const data: PromoCodeGetDTO[] = await response.json();

			if (!response.ok) {
				throw new Error('Erreur lors du chargement des codes promos');
			}

			set({ allPromoCodes: data });
		} catch (error) {
			const message =
				error instanceof Error ? error.message : 'Erreur inconnue';

			set({ error: message });
			toast({
				title: 'Erreur',
				description: message,
				variant: 'destructive',
			});
		} finally {
			set({ isLoading: false });
		}
	},
}));

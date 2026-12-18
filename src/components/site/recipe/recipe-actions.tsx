'use client';

import { Button } from '@/components/ui/button';
import { Printer, Share2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

type RecipeActionsProps = {
	title: string;
};

export default function RecipeActions({ title }: RecipeActionsProps) {
	const handlePrint = () => {
		window.print();
	};

	const handleShare = async () => {
		const url = new URL(window.location.pathname, window.location.origin)
			.href;

		if (navigator.share) {
			try {
				await navigator.share({ title, url });
				return;
			} catch (error) {
				if (error instanceof Error && error.name === 'AbortError') return;
			}
		}

		try {
			await navigator.clipboard.writeText(url);
			toast({
				title: 'Lien copié',
				description:
					'Le lien de la recette a été copié dans le presse-papiers.',
			});
		} catch {
			toast({
				title: 'Erreur',
				description: 'Impossible de copier le lien.',
				variant: 'destructive',
			});
		}
	};

	return (
		<div className="flex flex-wrap gap-2 print:hidden">
			<Button
				variant="outline"
				size="sm"
				className="gap-2 min-h-10 text-sm"
				onClick={handlePrint}
				aria-label="Imprimer la recette">
				<Printer className="h-4 w-4" aria-hidden="true" />
				Imprimer
			</Button>
			<Button
				variant="outline"
				size="sm"
				className="gap-2 min-h-10 text-sm"
				onClick={handleShare}
				aria-label="Partager la recette">
				<Share2 className="h-4 w-4" aria-hidden="true" />
				Partager
			</Button>
		</div>
	);
}

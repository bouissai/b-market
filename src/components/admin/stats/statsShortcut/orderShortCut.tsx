import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useLiveOrders } from '../../orderAdmin/live-orders';
import { ShoppingCart, Plus, Clock, ShoppingBasket } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function OrderShortCut() {
	const { pulse } = useLiveOrders();
	const router = useRouter();

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center">
					<ShoppingCart className="mr-2 h-5 w-5" /> Commandes
				</CardTitle>
			</CardHeader>
			<CardContent>
				<div className="space-y-2">
					<Button
						variant="outline"
						className="w-full justify-start"
						onClick={() => router.push('/admin/orders?status=new')}>
						<Plus className="mr-2 h-4 w-4" /> Nouvelle commande
					</Button>
					<Button
						variant="outline"
						className="w-full justify-start"
						onClick={() => router.push('/admin/orders?status=pending')}>
						<Clock className="mr-2 h-4 w-4" /> À confirmer (
						{pulse?.pending ?? '…'})
					</Button>
					{pulse?.waiting ? (
						<Button
							variant="outline"
							className="w-full justify-start"
							onClick={() =>
								router.push('/admin/orders?status=waiting')
							}>
							<Clock className="mr-2 h-4 w-4" /> Réponse client attendue
							({pulse.waiting})
						</Button>
					) : null}
					<Button
						variant="outline"
						className="w-full justify-start"
						onClick={() => router.push('/admin/orders?status=all')}>
						<ShoppingBasket className="mr-2 h-4 w-4" /> Toutes les
						commandes
					</Button>
				</div>
			</CardContent>
		</Card>
	);
}

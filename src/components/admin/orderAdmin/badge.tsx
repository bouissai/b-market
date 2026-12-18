import type { OrderStatusKey } from '@/types/order';

const states = {
	PENDING: ['À confirmer', 'bg-amber-100 text-amber-950'],
	AWAITING_CUSTOMER: [
		'Réponse client attendue',
		'bg-violet-100 text-violet-950',
	],
	PREPARING: ['En préparation', 'bg-blue-100 text-blue-900'],
	READY: ['Prête à retirer', 'bg-emerald-100 text-emerald-900'],
	PENDING_PAYMENT: ['À régler', 'bg-purple-100 text-purple-900'],
	COMPLETED: ['Retirée', 'bg-stone-100 text-stone-700'],
	CANCELLED: ['Annulée', 'bg-red-100 text-red-900'],
};

export default function OrderStatusBadge({
	status,
}: {
	status: OrderStatusKey;
}) {
	const [label, color] = states[status] ?? [
		'À vérifier',
		'bg-stone-100 text-stone-800',
	];
	return (
		<span
			className={
				'rounded-md inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold ' +
				color
			}>
			<span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
			{label}
		</span>
	);
}

export interface OrderDetailsDTO {
	id: number;
	userId: string;
	customerName: string;
	version: string;
	customerNote: string | null;
	customerEmail: string;
	customerPhone?: string;
	nbArticles: number;
	date: Date;
	total: number;
	status: keyof typeof OrderStatus;
	note: string | null;
	promoDiscount: number | null;
	online?: boolean;
	unavailableItems?: OrderItemDTO[];
	items: OrderItemDTO[];
}

interface OrderItemDTO {
	id: string;
	name: string;
	quantity: number;
	image?: string;
	price: number;
	articleId?: string;
	unit?: string;
}

export interface orderDTO {
	id: number;
	customerName: string;
	total: number;
	nbArticles: number;
	status: keyof typeof OrderStatus;
}

export type OrderSaveDTO = import('@/lib/reservation').AdminOrder;

export const OrderStatus = {
	PENDING: { status: 'En attente', color: 'pending', order: 1 },
	AWAITING_CUSTOMER: {
		status: 'Réponse attendue',
		color: 'pending',
		order: 1,
	},
	PREPARING: { status: 'En préparation', color: 'state', order: 2 },
	PENDING_PAYMENT: {
		status: 'En attente de paiement',
		color: 'info',
		order: 3,
	},
	READY: { status: 'Prête', color: 'success', order: 4 },
	COMPLETED: { status: 'Complétée', color: 'success', order: 5 },
	CANCELLED: { status: 'Annulée', color: 'destructive', order: 6 },
};
export type OrderStatusKey = keyof typeof OrderStatus;

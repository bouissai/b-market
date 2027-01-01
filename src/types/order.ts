export interface OrderDetailsDTO {
	replacements?: ReplacementDTO[];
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

export interface ReplacementLine {
	articleId: string;
	name: string;
	unit: string;
	quantity: number;
	price: number;
}

export interface ReplacementDTO {
	id: string;
	itemId: string;
	original: ReplacementLine;
	replacement: ReplacementLine;
	message: string;
	totalBefore: number;
	totalWith: number;
	totalWithout: number;
	status: 'PROPOSED' | 'REPLACED' | 'REMOVED' | 'CANCELLED';
	createdAt: string;
	answeredAt: string | null;
}

export interface ReplacementRequest {
	expectedVersion: string;
	proposal: {
		itemId: string;
		articleId: string;
		unit: string;
		name: string;
		quantity: number;
		price: number;
		birdCount?: number;
		message: string;
	};
}

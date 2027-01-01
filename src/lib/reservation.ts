import { articlePrice } from './article-admin';
import {
	isWholeBird,
	lineCents,
	minimumQuantity,
	displayQuantity,
} from '@/lib/quantities';
import { z } from 'zod';
import { OrderStatus, type OrderStatusKey } from '@/types/order';

export const identifier = z.string().trim().min(1).max(128);
export const quantity = z.number().min(0.25).max(99).multipleOf(0.25);
export const orderNumber = z
	.string()
	.regex(/^[1-9]\d{0,9}$/)
	.transform(Number)
	.pipe(z.number().max(2147483647));
export const promoInput = z
	.object({ code: z.string().trim().min(1).max(64) })
	.strict();
export const cartLine = z.object({ articleId: identifier, quantity }).strict();
export const cartLines = z
	.array(cartLine)
	.max(100)
	.refine(
		lines => new Set(lines.map(line => line.articleId)).size === lines.length,
	);
const reservationLines = cartLines.refine(lines => lines.length > 0);
const amount = z.number().finite().nonnegative();
const note = z.string().trim().max(1000);

export function reservationInput(version: string) {
	return z
		.object({
			orderItems: reservationLines,
			total: amount,
			promoCode: promoInput.shape.code.nullable(),
			customerNote: z.string().trim().max(400).optional(),
			birds: z
				.array(
					z
						.object({
							articleId: identifier,
							count: z.number().int().min(1).max(99),
						})
						.strict(),
				)
				.max(100)
				.optional(),
			termsRead: z.literal(true),
			termsVersion: z.literal(version),
		})
		.strict();
}

// L’administration et le site public utilisent des contrats distincts.
// Les coordonnées, le rôle et les tarifs ne viennent jamais du navigateur.
export const adminOrderInput = z
	.object({
		userId: identifier,
		orderItems: reservationLines,
		total: amount,
		promoCodeId: identifier.nullable(),
		note,
	})
	.strict();

export const editOrderInput = z
	.object({
		expectedVersion: z.iso.datetime(),
		status: z
			.enum(
				Object.keys(OrderStatus) as [OrderStatusKey, ...OrderStatusKey[]],
			)
			.optional(),
		note: note.optional(),
		updates: z
			.array(
				z.union([
					z
						.object({
							action: z.enum(['add', 'update']),
							articleId: identifier,
							quantity,
						})
						.strict(),
					z
						.object({
							action: z.literal('delete'),
							articleId: identifier,
						})
						.strict(),
				]),
			)
			.max(100)
			.default([]),
	})
	.strict()
	.refine(
		value => value.status || value.note !== undefined || value.updates.length,
	);
export const shortageInput = z
	.object({
		expectedVersion: z.iso.datetime(),
		unavailableItemIds: z
			.array(identifier)
			.min(1)
			.max(100)
			.refine(ids => new Set(ids).size === ids.length),
	})
	.strict();
export const proposalInput = z
	.object({
		expectedVersion: z.iso.datetime(),
		proposal: z
			.object({
				itemId: identifier,
				articleId: identifier,
				unit: z.string().trim().min(1).max(64),
				name: z.string().trim().min(1).max(120),
				quantity,
				price: articlePrice,
				birdCount: z.number().int().min(1).max(99).optional(),
				message: z.string().trim().max(500),
			})
			.strict(),
	})
	.strict();
// Le libellé validé accompagne le prix au kilo sur le bon, le compte et les e-mails.
export function replacementName(
	{ name, quantity, birdCount }: z.infer<typeof proposalInput>['proposal'],
	article: { name: string; unit: string },
) {
	if (!isWholeBird(article.name, article.unit))
		return birdCount === undefined ? name : null;
	if (
		!birdCount ||
		birdCount * minimumQuantity(article.unit, article.name) > quantity
	)
		return null;
	return name + ' · ' + displayQuantity(birdCount, 'pièce');
}

export const replacementDecisionInput = z
	.object({
		expectedVersion: z.iso.datetime(),
		replacementId: identifier,
		decision: z.enum(['replace', 'remove', 'cancel']),
	})
	.strict();
export type ReplacementDecision = z.infer<typeof replacementDecisionInput>;

export const decisionInput = z
	.object({
		expectedVersion: z.iso.datetime(),
		decision: z.enum(['accept', 'decline']),
	})
	.strict();
export const cancelInput = z.union([
	z
		.object({
			status: z.literal('CANCELLED'),
			cancelMyReservation: z.literal(true),
			expectedVersion: z.iso.datetime(),
		})
		.strict(),
	// Ancien onglet, uniquement avant toute proposition de la boutique.
	z.object({ status: z.literal('CANCELLED') }).strict(),
]);

export type Reservation = z.infer<ReturnType<typeof reservationInput>>;
export type AdminOrder = z.infer<typeof adminOrderInput>;
export type OrderChanges = z.infer<typeof editOrderInput>;

// Ne jamais déduire le nombre de volailles du poids ni croire les libellés du client.
// Cette consigne accompagne le bon, le suivi et les impressions sans modifier les anciennes commandes.
export function birdInstructions(
	items: {
		articleId: string;
		nameAtOrder: string;
		unit: string;
		quantity: number;
	}[],
	birds: Reservation['birds'] = [],
) {
	const whole = items.filter(i => isWholeBird(i.nameAtOrder, i.unit));
	const counts = new Map(birds.map(b => [b.articleId, b.count]));
	if (whole.length !== birds.length || counts.size !== birds.length)
		return null;
	const instructions: string[] = [];
	for (const i of whole) {
		const n = counts.get(i.articleId);
		if (
			!n ||
			!Number.isInteger(n) ||
			n < 1 ||
			n * minimumQuantity(i.unit, i.nameAtOrder) > i.quantity
		)
			return null;
		instructions.push(i.nameAtOrder + ' × ' + n);
	}
	return instructions.join('\n');
}

export function sameCart(
	expected: Reservation['orderItems'],
	actual: Reservation['orderItems'],
) {
	const amounts = new Map(actual.map(item => [item.articleId, item.quantity]));
	return (
		expected.length === actual.length &&
		expected.every(item => amounts.get(item.articleId) === item.quantity)
	);
}

export function validPromo(
	promo: {
		active: boolean;
		startDate: Date;
		endDate: Date | null;
		discount: number;
		maxUses: number | null;
		useCount: number;
	},
	now: Date,
) {
	return (
		promo.active &&
		promo.startDate <= now &&
		(!promo.endDate || promo.endDate > now) &&
		(promo.maxUses === null || promo.useCount < promo.maxUses) &&
		Number.isFinite(promo.discount) &&
		promo.discount > 0
	);
}

// Calcul en centimes. Une remise comprise entre 0 et 1 est un taux,
// une remise d’au moins 1 est un montant fixe en euros.
export function totals(
	items: { price: number; quantity: number }[],
	discount = 0,
) {
	const subtotal = items.reduce(
		(sum, item) => sum + lineCents(item.price, item.quantity),
		0,
	);
	const reduction = Math.min(
		subtotal,
		Math.round(discount < 1 ? subtotal * discount : discount * 100),
	);
	return {
		subtotal: subtotal / 100,
		reduction: reduction / 100,
		total: (subtotal - reduction) / 100,
	};
}

const euro = new Intl.NumberFormat('fr-FR', {
	style: 'currency',
	currency: 'EUR',
});
export const formatPrice = (value: number) => euro.format(value);

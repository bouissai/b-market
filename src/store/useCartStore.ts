import {
	unitStep,
	needsQuantityReview,
	validQuantity,
	isByWeight,
	unitChanged,
} from '@/lib/quantities';
import { create } from 'zustand';
import { z } from 'zod';
import { toast } from '@/hooks/use-toast';
import { identifier, quantity, totals } from '@/lib/reservation';
import type { CartItem } from '@/types/cart';
import type { ArticleGetDto } from '@/types/article';
import type { BulkCartResult } from '@/types/recipe';

export type CartMergeOption = 'merge' | 'db' | 'local';
type Article = Partial<ArticleGetDto>;
type CartStore = {
	owner: string | null | undefined;
	cartItems: CartItem[];
	localCart: CartItem[];
	remoteCart: CartItem[];
	isLoading: boolean;
	error: string | null;
	totalCartItems: number;
	totalPrice: number;
	showMergePopup: boolean;
	loadingItems: Set<string>;
	fetchCartItems: (owner?: string | null) => Promise<void>;
	addCartItem: (newItem: Article) => Promise<void>;
	addRecipeItems: (
		items: { article: ArticleGetDto; quantity: number }[],
	) => Promise<BulkCartResult>;
	removeFromCart: (item: Article) => Promise<void>;
	updateQuantity: (item: Article, quantity: number) => Promise<void>;
	handleMergeOption: (
		option: CartMergeOption,
		selection: CartItem[],
	) => Promise<void>;
	clearCart: () => Promise<void>;
};

const cartLifetime = 30 * 24 * 60 * 60 * 1000;
const itemsSchema = z
	.array(
		z.object({
			quantity,
			unitAtAdd: identifier.nullish(),
			article: z.object({
				id: identifier,
				name: z.string().min(1),
				unit: z.string(),
				image: z.string().optional(),
				price: z.number().finite().nonnegative(),
			}),
		}),
	)
	.max(100)
	.refine(items =>
		items.every(i =>
			validQuantity(i.quantity, i.unitAtAdd ?? i.article.unit),
		),
	);

function saveLocal(items: CartItem[]) {
	try {
		if (items.length)
			localStorage.setItem(
				'cart',
				JSON.stringify({ items, expires: Date.now() + cartLifetime }),
			);
		else localStorage.removeItem('cart');
	} catch {
		toast({
			title: 'Le navigateur ne permet pas de conserver le panier après cette visite.',
		});
	}
}

function loadLocal(): CartItem[] {
	try {
		const raw = localStorage.getItem('cart');
		if (!raw) return [];
		const data = JSON.parse(raw);
		if (Array.isArray(data)) {
			const items = itemsSchema.parse(data);
			saveLocal(items);
			return items;
		}
		if (typeof data.expires === 'number' && data.expires > Date.now())
			return itemsSchema.parse(data.items);
	} catch {
		// Un stockage local désactivé ou corrompu ne doit pas bloquer le site.
	}
	saveLocal([]);
	return [];
}

// Un panier invité peut contenir des photos et des prix vieux de 30 jours.
// En cas de panne, garder la sélection. Ne jamais convertir une quantité.
async function refreshGuestCart(items: CartItem[]) {
	try {
		const response = await fetch('/api/article', { cache: 'no-store' });
		if (!response.ok) return items;
		const { articles }: { articles: ArticleGetDto[] } = await response.json();
		const current = new Map(articles.map(a => [a.id, a]));
		return items.flatMap((item): CartItem[] => {
			const fresh = current.get(item.article.id!);
			if (!fresh) return [];
			// Garder l’unité d’origine jusqu’à une nouvelle sélection explicite.
			return [
				{
					...item,
					article: fresh,
					unitAtAdd: item.unitAtAdd ?? item.article.unit,
				},
			];
		});
	} catch {
		return items;
	}
}

export function lineItems(items: CartItem[]) {
	return items.map(item => ({
		articleId: item.article.id!,
		quantity: item.quantity,
	}));
}

function cartState(cartItems: CartItem[]) {
	const totalCartItems = cartItems.length;
	const { total } = totals(
		cartItems
			.filter(i => !needsQuantityReview(i))
			.map(item => ({
				price: item.article.price!,
				quantity: item.quantity,
			})),
	);
	return {
		cartItems,
		totalCartItems,
		totalPrice: total,
		localCart: [],
		remoteCart: [],
		showMergePopup: false,
		error: null,
	};
}

async function request(path: string, method = 'GET', body?: object) {
	const response = await fetch('/api/carts' + path, {
		method,
		cache: 'no-store',
		...(body && {
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body),
		}),
	});
	const data = await response.json().catch(() => null);
	if (!response.ok || !data)
		throw new Error(data?.message || 'Panier indisponible.');
	return data;
}

function notifyError(error: unknown) {
	const message =
		error instanceof Error && !(error instanceof TypeError)
			? error.message
			: 'Le panier est indisponible. Réessayez.';
	toast({ title: message, variant: 'destructive' });
	return message;
}

async function replaceCart(userId: string, items: CartItem[]) {
	const data = await request('/replace', 'PATCH', {
		userId,
		cartItems: items.map(i => ({
			articleId: i.article.id,
			quantity: i.quantity,
			unitAtAdd: i.unitAtAdd ?? i.article.unit,
		})),
	});
	saveLocal([]);
	return data.cartItems as CartItem[];
}

let latestRequest = 0;
export const useCartStore = create<CartStore>((set, get) => ({
	...cartState([]),
	owner: undefined,
	isLoading: true,
	loadingItems: new Set<string>(),

	fetchCartItems: async (owner = get().owner) => {
		if (owner === undefined) return;
		const token = ++latestRequest;
		if (owner !== get().owner)
			set({
				...cartState([]),
				owner,
				isLoading: true,
				loadingItems: new Set(),
			});
		let local = loadLocal();
		try {
			if (!owner) set(cartState(local));
			if (local.length) {
				const refreshed = await refreshGuestCart(local);
				// Le client a pu ajouter un article pendant la requête.
				if (
					token !== latestRequest ||
					(!owner && get().cartItems !== local)
				)
					return;
				if (refreshed.length !== local.length) saveLocal(refreshed);
				local = refreshed;
				if (!owner) set(cartState(local));
			}
			if (!owner) return;
			const { cartItems: remote } = await request(
				'/' + encodeURIComponent(owner),
			);
			if (token !== latestRequest) return;
			if (
				local.length &&
				(remote.length || local.some(needsQuantityReview))
			) {
				set({
					...cartState(remote),
					showMergePopup: true,
					localCart: local,
					remoteCart: remote,
				});
				return;
			}
			const items = local.length ? await replaceCart(owner, local) : remote;
			if (token === latestRequest) set(cartState(items));
		} catch (error) {
			if (token === latestRequest) set({ error: notifyError(error) });
		} finally {
			if (token === latestRequest) set({ isLoading: false });
		}
	},

	handleMergeOption: async (option, selection) => {
		const { owner, remoteCart } = get();
		if (!owner) return;
		try {
			const items =
				option === 'db' ? remoteCart : await replaceCart(owner, selection);
			if (option === 'db') saveLocal([]);
			if (owner === get().owner) set(cartState(items));
		} catch (error) {
			notifyError(error);
		}
	},

	addCartItem: async article => {
		const previous = get().cartItems.find(
			line => line.article.id === article.id,
		);
		await get().updateQuantity(
			article,
			!previous ||
				needsQuantityReview(previous) ||
				unitChanged(previous.article.unit, article.unit)
				? unitStep(article.unit)
				: previous.quantity + unitStep(article.unit),
		);
	},

	addRecipeItems: async items => {
		const result: BulkCartResult = { added: [], skipped: [], errors: [] };
		if (!items.length) return result;
		const { owner, cartItems } = get();
		try {
			if (owner === undefined || get().isLoading)
				throw new Error('Panier en cours de chargement.');
			if (owner) {
				const added = await request('/items/bulk', 'POST', {
					items: lineItems(items),
				});
				if (get().owner === owner) await get().fetchCartItems();
				return added;
			}
			const updated = new Map(
				cartItems.map(item => [item.article.id, item]),
			);
			for (const item of items) {
				const articleId = item.article.id;
				const current = updated.get(articleId);
				if (
					current &&
					(needsQuantityReview(current) ||
						unitChanged(current.article.unit, item.article.unit))
				) {
					result.errors.push({
						articleId,
						reason:
							'L’unité de ' +
							item.article.name +
							' a changé. Vérifiez votre panier.',
					});
					continue;
				}
				const count = (current?.quantity ?? 0) + item.quantity;
				if (
					!validQuantity(item.quantity, item.article.unit) ||
					!validQuantity(count, item.article.unit) ||
					(!updated.has(articleId) && updated.size >= 100)
				) {
					result.errors.push({
						articleId,
						reason: 'Quantité maximale dépassée.',
					});
					continue;
				}
				updated.set(articleId, { ...item, quantity: count });
				result.added.push({
					articleId,
					name: item.article.name,
					quantity: item.quantity,
				});
			}
			const next = [...updated.values()];
			saveLocal(next);
			set(cartState(next));
		} catch (error) {
			result.errors.push({
				articleId: items[0].article.id,
				reason: notifyError(error),
			});
		}
		return result;
	},

	updateQuantity: async (article, count) => {
		const { owner, cartItems, loadingItems, isLoading } = get();
		const articleId = article.id;
		if (!articleId || loadingItems.has(articleId)) return;
		if (owner === undefined || isLoading) {
			toast({
				title: 'Panier en cours de chargement. Réessayez dans un instant.',
			});
			return;
		}
		if (count !== 0 && !validQuantity(count, article.unit)) {
			toast({
				title: isByWeight(article.unit)
					? 'Vérifiez le poids minimum et choisissez un multiple de 250 g, jusqu’à 99 kg.'
					: 'Choisissez une quantité entière comprise entre 1 et 99.',
			});
			return;
		}
		set({ loadingItems: new Set([...loadingItems, articleId]) });
		try {
			if (owner) {
				await request('/items', count ? 'POST' : 'DELETE', {
					userId: owner,
					articleId,
					...(count && { quantity: count, unit: article.unit }),
				});
				if (owner === get().owner) await get().fetchCartItems();
			} else {
				const updated = new Map(
					cartItems.map(item => [item.article.id, item]),
				);
				if (count) updated.set(articleId, { article, quantity: count });
				else updated.delete(articleId);
				if (updated.size > 100)
					throw new Error('Le panier contient déjà 100 références.');
				const next = [...updated.values()];
				saveLocal(next);
				set(cartState(next));
			}
		} catch (error) {
			notifyError(error);
		} finally {
			const loading = new Set(get().loadingItems);
			loading.delete(articleId);
			set({ loadingItems: loading });
		}
	},

	removeFromCart: article => get().updateQuantity(article, 0),

	clearCart: async () => {
		const { owner } = get();
		try {
			if (owner) await request('', 'DELETE', { userId: owner });
			else saveLocal([]);
			if (owner === get().owner) set(cartState([]));
		} catch (error) {
			notifyError(error);
		}
	},
}));

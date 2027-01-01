'use client';

import {
	createContext,
	useContext,
	useRef,
	useState,
	type ReactNode,
} from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Check, ArrowRight } from 'lucide-react';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from '@/components/ui/dialog';
import { hasShopPrice } from '@/lib/shop-prices';
import { loginLink } from '@/lib/login-target';
import {
	displayQuantity,
	minimumQuantity,
	unitStep,
	linePrice,
} from '@/lib/quantities';
import {
	remainingIngredients,
	servingsLabel,
	scaleIngredient,
	shoppingList,
	type Pack,
} from '@/lib/kitchen';
import { productHref } from '@/lib/catalogue';
import { formatPrice, totals } from '@/lib/reservation';
import { useCartStore } from '@/store/useCartStore';
import { EstimateNotice } from '@/components/site/estimate-notice';
import { PriceMark } from '@/components/site/price-mark';
import type { RecipeIngredientDto } from '@/types/recipe';

type Selection = {
	ingredients: RecipeIngredientDto[];
	servings: number;
	portions: number;
	list: Pack[];
	setPortions(n: number): void;
	show(button: HTMLButtonElement): void;
};
const SelectionContext = createContext<Selection | null>(null);
export function useRecipeSelection() {
	const selection = useContext(SelectionContext);
	if (!selection) throw new Error('Sélection de recette manquante.');
	return selection;
}

// Le panier et la liste de cuisine partagent le même nombre de personnes.
// Les coches de la recette restent indépendantes du choix des produits.
export function RecipeSelection({
	ingredients,
	servings,
	children,
}: Pick<Selection, 'ingredients' | 'servings'> & { children: ReactNode }) {
	const [portions, setPortions] = useState(servings);
	const [open, setOpen] = useState(false);
	const trigger = useRef<HTMLButtonElement | null>(null);
	const list = shoppingList(ingredients, portions / servings);
	function show(button: HTMLButtonElement) {
		trigger.current = button;
		setOpen(true);
	}
	return (
		<SelectionContext.Provider
			value={{ ingredients, servings, portions, list, setPortions, show }}>
			{children}
			{list.length > 0 && (
				<Dialog open={open} onOpenChange={setOpen}>
					<SelectionDialog returnFocus={() => trigger.current?.focus()} />
				</Dialog>
			)}
		</SelectionContext.Provider>
	);
}

export function Portions({ disabled = false }: { disabled?: boolean }) {
	const { servings, portions, setPortions } = useRecipeSelection();
	return (
		<div className="flex items-center justify-between gap-2 flex-wrap">
			<div className="cook-stepper">
				<button
					type="button"
					className="print:hidden"
					onClick={() => setPortions(portions - 1)}
					aria-label="Une personne de moins"
					disabled={disabled || portions <= 1}>
					<Minus size={18} />
				</button>
				<output className="font-bold min-w-28 text-center text-sm">
					{servingsLabel(portions)}
				</output>
				<button
					type="button"
					className="print:hidden"
					onClick={() => setPortions(portions + 1)}
					aria-label="Une personne de plus"
					disabled={disabled || portions >= Math.max(30, servings)}>
					<Plus size={18} />
				</button>
			</div>
			{portions !== servings && (
				<button
					type="button"
					disabled={disabled}
					className="print:hidden underline text-sm"
					onClick={() => setPortions(servings)}>
					Rétablir
				</button>
			)}
		</div>
	);
}

export default function RecipeCartButton({
	compact = false,
}: {
	compact?: boolean;
}) {
	const { list, ingredients, show } = useRecipeSelection();
	if (!list.length) return null;
	const available = list.reduce((n, pack) => n + pack.needs.length, 0);
	return (
		<div
			className={
				compact
					? 'print:hidden mt-4'
					: 'print:hidden flex items-center flex-wrap gap-x-4 gap-y-2'
			}>
			<button
				type="button"
				className={
					compact ? 'shop-link min-h-11' : 'shop-button max-sm:w-full'
				}
				onClick={e => show(e.currentTarget)}
				aria-haspopup="dialog">
				<ShoppingBag size={18} aria-hidden />
				Choisir{' '}
				{list.length === 1
					? 'le produit'
					: 'les ' + list.length + ' produits'}{' '}
				B Market
			</button>
			{!compact && available < ingredients.length && (
				<span className="text-sm text-stone-300 max-sm:w-full max-sm:text-center">
					{available} ingrédient{available > 1 ? 's' : ''} sur{' '}
					{ingredients.length} au catalogue
				</span>
			)}
		</div>
	);
}

function SelectionDialog({ returnFocus }: { returnFocus: () => void }) {
	const { ingredients, list, portions, servings } = useRecipeSelection();
	const { data: session } = useSession();
	const add = useCartStore(s => s.addRecipeItems);
	const unavailable = useCartStore(
		s =>
			s.owner === undefined ||
			s.isLoading ||
			s.loadingItems.size > 0 ||
			s.showMergePopup,
	);
	const [lastPortions, setLastPortions] = useState(portions);
	const [counts, setCounts] = useState(() =>
		list.map(line => Math.min(line.quantity, 99)),
	);
	const [busy, setBusy] = useState(false);
	const [success, setSuccess] = useState(false);
	const [error, setError] = useState('');
	// Adapter les poids aux convives sans réintroduire un produit retiré.
	if (lastPortions !== portions) {
		setLastPortions(portions);
		setCounts(
			list.map((line, i) =>
				counts[i] === 0 ? 0 : Math.min(line.quantity, 99),
			),
		);
		setError('');
		setSuccess(false);
	}
	const chosen = list
		.map(({ article }, i) => ({ article, quantity: counts[i] }))
		.filter(p => p.quantity > 0);
	const others = remainingIngredients(
		ingredients,
		chosen.map(p => p.article.id),
	);
	const total = totals(
		chosen.map(p => ({ price: p.article.price, quantity: p.quantity })),
	).total;
	function change(index: number, n: number) {
		const { name, unit } = list[index].article;
		const min = minimumQuantity(unit, name);
		const next = n < min ? (counts[index] === 0 && n > 0 ? min : 0) : n;
		setCounts(counts.map((v, i) => (i === index ? next : v)));
		setError('');
	}
	async function submit() {
		if (!chosen.length || unavailable || busy || success) return;
		setBusy(true);
		setError('');
		try {
			const result = await add(chosen);
			if (result.errors.length || result.skipped.length) {
				const added = result.added.map(a => a.articleId);
				setCounts(
					counts.map((n, i) =>
						added.includes(list[i].article.id) ? 0 : n,
					),
				);
				setError(
					(added.length ? 'Ajout partiel. ' : '') +
						(result.errors[0]?.reason ||
							'Vérifiez les articles de votre panier.'),
				);
			} else if (result.added.length) setSuccess(true);
			else setError('Aucun article ajouté. Vérifiez votre panier.');
		} catch {
			setError('Vérifiez votre panier avant de réessayer.');
		} finally {
			setBusy(false);
		}
	}

	return (
		<DialogContent
			onCloseAutoFocus={e => {
				e.preventDefault();
				returnFocus();
			}}
			className="max-h-[94dvh] flex flex-col gap-0 overflow-y-auto p-0 rounded-xl w-[calc(100%-1rem)] [&>button:last-child]:p-3 [&>button:last-child]:top-2 [&>button:last-child]:right-2">
			<div className="px-4 sm:px-5 pt-4 pb-3 border-b">
				<DialogTitle className="pr-10 text-xl leading-tight">
					Produits de la boucherie
				</DialogTitle>
				<DialogDescription className="mt-1 text-stone-300">
					Les quantités sont arrondies aux portions vendues. Ajustez-les
					avant l’ajout.
				</DialogDescription>
			</div>
			<div className="overflow-y-auto overscroll-contain px-4 sm:px-5 py-3 min-h-28">
				<Portions disabled={busy || success} />
				<ul className="divide-y divide-white/15">
					{list.map(({ article: a, needs }, i) => (
						<li className="py-3" key={a.id}>
							<div className="flex justify-between gap-3">
								<Link
									href={productHref(a.id)}
									className="font-bold hover:underline underline-offset-4 break-words min-w-0">
									{a.name}
								</Link>
								<span
									data-nosnippet=""
									className="text-right font-bold tabular-nums whitespace-nowrap">
									{formatPrice(linePrice(a.price, counts[i]))}
								</span>
							</div>
							<p className="mt-1 mb-2 text-sm text-stone-300 break-words">
								{formatPrice(a.price)}
								<PriceMark article={a} /> / {a.unit}
								{!hasShopPrice(a) && ' (indicatif)'} · Recette ·{' '}
								{needs.join(' + ')}
							</p>
							<div className="flex items-center gap-3 flex-wrap">
								<div className="cook-stepper">
									<button
										type="button"
										aria-label={'Diminuer ' + a.name}
										disabled={!counts[i] || busy || success}
										onClick={() =>
											change(i, counts[i] - unitStep(a.unit))
										}>
										<Minus size={16} />
									</button>
									<output className="text-center text-sm font-bold min-w-[78px]">
										{displayQuantity(counts[i], a.unit)}
									</output>
									<button
										type="button"
										aria-label={'Augmenter ' + a.name}
										disabled={counts[i] >= 99 || busy || success}
										onClick={() =>
											change(i, counts[i] + unitStep(a.unit))
										}>
										<Plus size={16} />
									</button>
								</div>
								{!success && (
									<button
										type="button"
										disabled={busy}
										onClick={() =>
											change(
												i,
												counts[i]
													? 0
													: Math.min(list[i].quantity, 99),
											)
										}
										className="text-sm text-accent underline underline-offset-4 min-h-10"
										aria-label={
											(counts[i] ? 'Retirer ' : 'Rétablir ') + a.name
										}>
										{counts[i] ? 'Retirer' : 'Rétablir'}
									</button>
								)}
							</div>
						</li>
					))}
				</ul>
				{others.length > 0 && (
					<details className="border-t pt-3 text-sm text-stone-300">
						<summary className="cursor-pointer font-bold text-stone-100 py-1">
							À prévoir séparément ({others.length})
						</summary>
						<ul className="mt-1">
							{others.map(i => (
								<li key={i.id} className="py-1 break-words">
									{i.name} ·{' '}
									{scaleIngredient(
										i.displayQuantity,
										portions / servings,
									)}
								</li>
							))}
						</ul>
					</details>
				)}
			</div>
			<div className="px-4 py-3 sm:px-5 border-t space-y-2">
				{error && (
					<p role="alert" className="text-rose-200 text-sm">
						{error}
					</p>
				)}
				{success ? (
					<>
						<p
							role="status"
							className="font-semibold text-sm text-emerald-300 flex items-center gap-2">
							<Check size={18} aria-hidden />
							Votre sélection a été ajoutée au panier.
							{!session?.user.canReserve &&
								' Réservation sur autorisation au comptoir.'}
						</p>
						<Link
							href={session ? '/checkout' : loginLink('/checkout')}
							className="shop-button w-full">
							{session ? 'Voir mon panier' : 'Me connecter à mon compte'}
							<ArrowRight size={17} aria-hidden />
						</Link>
					</>
				) : (
					<>
						<p className="text-xs leading-relaxed text-stone-300">
							<EstimateNotice items={chosen} />{' '}
							{!session?.user.canReserve && (
								<Link
									className="underline underline-offset-4"
									href="/faq#retrait">
									Activation au comptoir
								</Link>
							)}
						</p>
						<button
							type="button"
							onClick={submit}
							disabled={!chosen.length || busy || unavailable}
							className="shop-button w-full disabled:opacity-60 disabled:cursor-not-allowed">
							<ShoppingBag size={18} aria-hidden />
							{busy ? (
								'Ajout…'
							) : (
								<span data-nosnippet="">
									Ajouter au panier · {formatPrice(total)}
								</span>
							)}
						</button>
					</>
				)}
			</div>
		</DialogContent>
	);
}

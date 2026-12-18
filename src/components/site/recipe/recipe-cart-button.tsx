'use client';
import { unitStep, linePrice } from '@/lib/quantities';
import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { loginLink } from '@/lib/login-target';
import Link from 'next/link';
import {
	Minus,
	Plus,
	ShoppingBag,
	ArrowRight,
	ChevronDown,
} from 'lucide-react';
import { shoppingList } from '@/lib/kitchen';
import { displayQuantity } from '@/lib/order-flow';
import { productHref } from '@/lib/catalogue';
import { formatPrice, totals } from '@/lib/reservation';
import { useCartStore } from '@/store/useCartStore';
import { EstimateNotice } from '@/components/site/estimate-notice';
import type { RecipeIngredientDto } from '@/types/recipe';

export default function RecipeCartButton({
	ingredients,
	ratio,
}: {
	ingredients: RecipeIngredientDto[];
	ratio: number;
}) {
	const { data: session } = useSession();
	const add = useCartStore(s => s.addRecipeItems);
	const unavailable = useCartStore(
		s => s.owner === undefined || s.isLoading || s.showMergePopup,
	);
	const list = shoppingList(ingredients, ratio);
	const [counts, setCounts] = useState(() =>
		list.map(line => Math.min(line.quantity, 99)),
	);
	const [busy, setBusy] = useState(false);
	const [success, setSuccess] = useState(false);
	const [error, setError] = useState('');
	if (!list.length) return null;
	const chosen = list
		.map(({ article }, i) => ({ article, quantity: counts[i] }))
		.filter(p => p.quantity > 0);
	const total = totals(
		chosen.map(p => ({ price: p.article.price, quantity: p.quantity })),
	).total;
	function change(index: number, n: number) {
		setCounts(counts.map((v, i) => (i === index ? n : v)));
		setSuccess(false);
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
		<details
			className="group print:hidden mt-5 border-t border-white/15"
			open={list.length <= 2}>
			<summary className="flex justify-between gap-2 items-center text-accent cursor-pointer list-none pt-5 [&::-webkit-details-marker]:hidden">
				<ShoppingBag size={20} aria-hidden />
				<span className="flex-1 font-bold">
					Préparer mon panier{' '}
					<span
						data-nosnippet=""
						className="block text-xs font-normal text-stone-300 mt-1">
						{chosen.length} produit{chosen.length > 1 ? 's' : ''} ·{' '}
						Estimation TTC {formatPrice(total)}
					</span>
				</span>
				<ChevronDown
					size={20}
					className="group-open:rotate-180"
					aria-hidden
				/>
			</summary>
			<div id="selection" className="scroll-mt-44">
				<h3 className="sr-only">
					Produits de la recette en vente chez B Market
				</h3>
				<p className="text-sm my-3 leading-relaxed text-stone-300">
					Les poids souhaités sont arrondis au quart de kilo supérieur, les
					pièces et sachets à l’unité. Passez à zéro pour retirer un
					produit.
				</p>
				<ul className="divide-y divide-white/15">
					{list.map(({ article: a, needs }, i) => (
						<li className="py-4 space-y-3" key={a.id}>
							<Link
								href={productHref(a.id)}
								className="font-bold hover:underline underline-offset-4">
								{a.name}
							</Link>
							<p className="text-xs leading-relaxed text-stone-300">
								Recette · {needs.join(' + ')}
							</p>
							<div className="flex justify-between gap-2 items-center">
								<div className="cook-stepper">
									<button
										type="button"
										aria-label={'Diminuer ' + a.name}
										disabled={counts[i] === 0 || busy || success}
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
								<span
									data-nosnippet=""
									className="text-right text-sm tabular-nums">
									{formatPrice(linePrice(a.price, counts[i]))}
								</span>
							</div>
						</li>
					))}
				</ul>
				<p className="mb-4 text-sm leading-relaxed text-stone-300">
					<EstimateNotice items={chosen} />{' '}
					{!session?.user.canReserve && (
						<Link
							className="underline underline-offset-4"
							href="/faq#retrait">
							Qui peut réserver ?
						</Link>
					)}
				</p>
				{success ? (
					<div className="space-y-3">
						<p role="status" className="text-sm text-emerald-300">
							Votre sélection a été ajoutée au panier.
						</p>
						<Link
							href={session ? '/checkout' : loginLink('/checkout')}
							className="shop-button w-full">
							{session
								? 'Vérifier mon panier'
								: 'Se connecter pour réserver'}
							<ArrowRight size={17} aria-hidden />
						</Link>
					</div>
				) : (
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
				)}
				{error && (
					<p role="alert" className="mt-3 text-sm text-rose-200">
						{error}
					</p>
				)}
			</div>
		</details>
	);
}

'use client';
import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useArticleStore } from '@/store/useArticleStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { QuantityPicker } from '@/components/quantity-picker';
import { minimumQuantity, linePrice } from '@/lib/quantities';
import { formatPrice } from '@/lib/reservation';
import { normalizeWords } from '@/lib/kitchen';
import type { OrderDetailsDTO } from '@/types/order';

type Items = OrderDetailsDTO['items'];
export function OrderItems({
	items,
	original = [],
	onChange,
	disabled,
}: {
	items: Items;
	original?: Items;
	onChange: (items: Items) => void;
	disabled: boolean;
}) {
	const { articles, fetchArticles, isLoading, error } = useArticleStore();
	const [query, setQuery] = useState('');
	const [expanded, setExpanded] = useState(false);
	useEffect(() => {
		void fetchArticles();
	}, [fetchArticles]);
	const available = articles.filter(
		a =>
			!items.some(i => i.articleId === a.id) &&
			normalizeWords(a.name + ' ' + a.categoryName).includes(
				normalizeWords(query),
			),
	);
	return (
		<section className="min-w-0 space-y-3">
			<h3 className="font-semibold text-sm">Produits</h3>
			<Input
				type="search"
				autoComplete="off"
				disabled={disabled}
				aria-label="Chercher un produit"
				placeholder="Nom du produit ou rayon"
				value={query}
				onFocus={() => setExpanded(true)}
				onChange={e => {
					setExpanded(true);
					setQuery(e.target.value);
				}}
			/>
			{expanded && (
				<div className="rounded border">
					<div className="flex items-center justify-between p-2 text-sm">
						<span>
							{isLoading
								? 'Chargement…'
								: available.length +
									' produit' +
									(available.length === 1 ? '' : 's')}
						</span>
						<button
							type="button"
							className="font-semibold underline p-1"
							onClick={() => setExpanded(false)}>
							Fermer la liste
						</button>
					</div>
					{error && (
						<p role="alert" className="p-3 text-red-800">
							Chargement impossible.{' '}
							<button
								type="button"
								className="underline"
								onClick={() => fetchArticles()}>
								Réessayer
							</button>
						</p>
					)}
					<ul className="max-h-48 divide-y overflow-y-auto">
						{available.map(a => (
							<li key={a.id}>
								<button
									type="button"
									className="p-3 w-full flex gap-2 items-center hover:bg-stone-100 text-sm text-left"
									aria-label={'Ajouter ' + a.name}
									disabled={disabled}
									onClick={() => {
										const prior = original.find(
											i => i.articleId === a.id,
										);
										onChange([
											...items,
											prior ?? {
												id: a.id,
												articleId: a.id,
												name: a.name,
												price: a.price,
												unit: a.unit,
												quantity: minimumQuantity(a.unit, a.name),
											},
										]);
										setQuery('');
										setExpanded(false);
									}}>
									<Plus size={16} aria-hidden />
									<span className="flex-1">{a.name}</span>
									<span>
										{formatPrice(a.price)} / {a.unit}
									</span>
								</button>
							</li>
						))}
					</ul>
				</div>
			)}
			{items.length > 0 && (
				<ul className="divide-y border-y">
					{items.map(i => (
						<li key={i.id} className="py-3 space-y-2">
							<div className="flex items-start justify-between gap-3 text-sm">
								<div>
									<strong>{i.name}</strong> · {formatPrice(i.price)} /{' '}
									{i.unit}
								</div>
								<strong className="shrink-0">
									{formatPrice(linePrice(i.price, i.quantity))}
								</strong>
							</div>
							<div className="flex items-center justify-between gap-2">
								<QuantityPicker
									name={i.name}
									unit={i.unit}
									quantity={i.quantity}
									onChange={q =>
										onChange(
											items.map(row =>
												row.id === i.id
													? { ...row, quantity: q }
													: row,
											),
										)
									}
									disabled={disabled}
								/>
								<Button
									type="button"
									variant="ghost"
									size="icon"
									aria-label={'Retirer ' + i.name}
									disabled={disabled}
									onClick={() =>
										onChange(items.filter(row => row.id !== i.id))
									}>
									<Trash2 />
								</Button>
							</div>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}

'use client';
import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogDescription,
	DialogTrigger,
} from '@/components/ui/dialog';
import { useArticleStore } from '@/store/useArticleStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import { parsePrice, priceText } from '@/lib/article-admin';
import { planSuggestions } from '@/lib/article-suggestions';

export function ArticleSuggestions({
	onDone,
}: {
	onDone: (message: string) => void;
}) {
	const { articles } = useArticleStore();
	const { categories, isLoading, error, fetchCategories } = useCategoryStore();
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [chosen, setChosen] = useState<string[]>([]);
	const [prices, setPrices] = useState<Record<string, string>>({});
	const [notice, setNotice] = useState('');
	const plan = planSuggestions(articles, categories).filter(
		item => !item.exists,
	);
	const available = plan.filter(item => item.categoryId);
	const selected = available.filter(item => chosen.includes(item.id));
	const entries = selected.map(item => ({
		id: item.id,
		price: parsePrice(prices[item.id] ?? priceText(item.price)),
	}));
	const invalid = entries.some(row => !row.price);
	const groups = [...new Set(plan.map(row => row.rayon))];
	async function publish() {
		if (busy || !entries.length || invalid) return;
		setBusy(true);
		setNotice('');
		try {
			const response = await fetch('/api/admin/articles/suggestions', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(entries),
			});
			const result = await response.json();
			if (!response.ok) {
				setNotice(result.message || 'Vérifiez les produits sélectionnés.');
				return;
			}
			setOpen(false);
			const message =
				result.added === 1
					? '1 produit publié.'
					: result.added + ' produits publiés.';
			onDone(
				message +
					(result.skipped
						? ' Les produits déjà présents restent inchangés.'
						: ''),
			);
		} catch {
			setNotice(
				'Connexion interrompue. Vérifiez le catalogue avant de recommencer.',
			);
		} finally {
			setBusy(false);
		}
	}
	return (
		<Dialog
			open={open}
			onOpenChange={value => {
				if (busy) return;
				if (value) {
					setChosen([]);
					setPrices({});
					setNotice('');
					void fetchCategories();
				}
				setOpen(value);
			}}>
			<DialogTrigger asChild>
				<Button variant="outline" className="min-h-11 px-3 text-stone-800">
					<BookOpen aria-hidden />
					Fiches à compléter
				</Button>
			</DialogTrigger>
			<DialogContent className="p-0 gap-0 grid-rows-[auto_minmax(0,1fr)_auto] max-h-[94dvh] sm:max-w-xl overflow-hidden">
				<DialogHeader className="text-left border-b p-4 pr-11">
					<DialogTitle>Fiches de boucherie</DialogTitle>
					<DialogDescription className="text-stone-700">
						Cochez les produits que vous vendez. Ajustez les prix TTC au
						kilo avant publication.
					</DialogDescription>
				</DialogHeader>
				<div className="overflow-y-auto overscroll-contain px-4 py-3">
					{isLoading ? (
						<p role="status">Recherche des rayons…</p>
					) : error ? (
						<p role="alert" className="text-red-800">
							{error}
						</p>
					) : !plan.length ? (
						<p>
							Toutes les fiches proposées sont déjà dans le catalogue.
						</p>
					) : (
						<>
							<p className="text-sm text-stone-700">
								Prix de départ calculés sur deux tarifs de boucheries
								halal en ligne. L’image du rayon sera utilisée en
								attendant votre photo.
							</p>
							{groups.map(rayon => {
								const rows = plan.filter(item => item.rayon === rayon);
								return (
									<fieldset
										key={rayon}
										className="mt-4 min-w-0"
										disabled={busy}>
										<legend className="font-bold text-base">
											{rayon}
										</legend>
										{!rows[0].categoryId ? (
											<p className="text-sm text-red-800 py-2">
												Créez ou vérifiez ce rayon pour activer ces
												fiches.
											</p>
										) : (
											rows.map(row => {
												const checked = chosen.includes(row.id);
												const value =
													prices[row.id] ?? priceText(row.price);
												return (
													<div
														key={row.id}
														className={
															'flex gap-2 items-center border-b py-1 px-1.5 ' +
															(checked ? 'bg-amber-50' : '')
														}>
														<label className="flex items-center gap-2 min-h-12 cursor-pointer grow text-sm font-semibold">
															<input
																type="checkbox"
																className="size-5 shrink-0 accent-stone-800"
																checked={checked}
																onChange={() =>
																	setChosen(list =>
																		checked
																			? list.filter(
																					id =>
																						id !== row.id,
																				)
																			: [...list, row.id],
																	)
																}
															/>
															{row.name}
														</label>
														<label className="inline-flex items-center gap-1">
															<span className="sr-only">
																Prix de {row.name} au kilo en
																euros
															</span>
															<input
																type="text"
																inputMode="decimal"
																value={value}
																aria-invalid={
																	checked && !parsePrice(value)
																}
																onChange={event =>
																	setPrices({
																		...prices,
																		[row.id]:
																			event.target.value,
																	})
																}
																onFocus={e => e.target.select()}
																className="w-[5rem] h-11 rounded-md border text-right tabular-nums px-2 bg-white aria-[invalid=true]:border-red-700"
															/>
															<span aria-hidden>€</span>
														</label>
													</div>
												);
											})
										)}
									</fieldset>
								);
							})}
						</>
					)}
				</div>
				<div className="border-t p-4 space-y-3">
					{(notice || invalid) && (
						<p role="alert" className="text-sm text-red-800">
							{notice ||
								'Vérifiez les prix cochés. Entrez un montant positif avec deux décimales au maximum.'}
						</p>
					)}
					<div className="flex gap-2 justify-end flex-wrap">
						<Button
							type="button"
							className="min-h-11 px-3"
							variant="outline"
							disabled={busy}
							onClick={() => setOpen(false)}>
							Annuler
						</Button>
						{!!plan.length && (
							<Button
								type="button"
								className="min-h-11 px-3"
								disabled={
									busy ||
									invalid ||
									!entries.length ||
									isLoading ||
									!!error
								}
								onClick={publish}>
								{busy
									? 'Publication…'
									: entries.length
										? 'Publier ' +
											entries.length +
											' produit' +
											(entries.length === 1 ? '' : 's')
										: 'Publier la sélection'}
							</Button>
						)}
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}

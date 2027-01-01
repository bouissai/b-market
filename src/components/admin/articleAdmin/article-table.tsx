'use client';
import { useState } from 'react';
import { Camera, Pencil, Search } from 'lucide-react';
import { ShopImage } from '@/components/site/shop-image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogDescription,
} from '@/components/ui/dialog';
import { imageUrl, isPhotoPending } from '@/lib/catalogue';
import { hasShopPrice } from '@/lib/shop-prices';
import { parsePrice, priceText, cleanUnit } from '@/lib/article-admin';
import { normalizeWords } from '@/lib/kitchen';
import { rayonName } from '@/lib/rayons';
import { formatPrice } from '@/lib/reservation';
import { useArticleStore } from '@/store/useArticleStore';
import type { ArticleGetDto } from '@/types/article';

function PriceDialog({
	article,
	close,
}: {
	article: ArticleGetDto;
	close: () => void;
}) {
	const { updateArticle } = useArticleStore();
	const [text, setText] = useState(priceText(article.price));
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);
	const price = parsePrice(text);
	async function save() {
		if (busy || !price) return;
		setBusy(true);
		const saved = await updateArticle({
			id: article.id,
			expectedVersion: article.version,
			price,
		});
		if (saved) {
			close();
			return;
		}
		setBusy(false);
		setError(
			useArticleStore.getState().error || 'Enregistrement impossible.',
		);
	}
	return (
		<Dialog
			open
			onOpenChange={open => {
				if (!open && !busy) close();
			}}>
			<DialogContent className="max-w-sm p-5 max-h-[92dvh] overflow-y-auto">
				<DialogHeader className="text-left pr-8">
					<DialogTitle className="break-words">{article.name}</DialogTitle>
					<DialogDescription className="text-stone-700">
						Prix affiché de {formatPrice(article.price)} /{' '}
						{cleanUnit(article.unit)}
					</DialogDescription>
				</DialogHeader>
				<form
					className="space-y-4"
					onSubmit={e => {
						e.preventDefault();
						void save();
					}}>
					<label className="block font-bold text-sm">
						Nouveau prix TTC en € / {cleanUnit(article.unit)}
						<Input
							className="mt-2 h-12 bg-white font-bold text-lg tabular-nums"
							inputMode="decimal"
							onFocus={e => e.target.select()}
							value={text}
							onChange={e => setText(e.target.value)}
							required
							disabled={busy}
						/>
					</label>
					{price && !hasShopPrice({ ...article, price }) && (
						<p className="text-sm text-stone-700">
							Ce montant restera indicatif sur le site tant qu’il ne
							figure pas dans la grille des tarifs confirmés.
						</p>
					)}
					{!price && (
						<p role="alert" className="text-red-800 text-sm">
							Saisissez un prix positif avec deux décimales au maximum.
						</p>
					)}
					{error && (
						<p role="alert" className="text-red-800 text-sm">
							{error}
						</p>
					)}
					<div className="flex flex-wrap gap-2 justify-end">
						<Button
							type="button"
							className="min-h-11"
							variant="outline"
							onClick={close}
							disabled={busy}>
							Annuler
						</Button>
						<Button
							className="min-h-11"
							disabled={busy || !price || price === article.price}>
							{busy ? 'Enregistrement…' : 'Enregistrer'}
						</Button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}

const selectClass =
	'min-h-11 min-w-0 w-full border rounded-md bg-white px-2 text-base sm:text-sm font-medium';
const collator = new Intl.Collator('fr', {
	sensitivity: 'base',
	numeric: true,
});

export function ArticleTable({
	data,
	onEdit,
}: {
	data: ArticleGetDto[];
	onEdit: (article: ArticleGetDto) => void;
}) {
	const [query, setQuery] = useState('');
	const [rayon, setRayon] = useState('');
	const [missingPhoto, setMissingPhoto] = useState(false);
	const [indicative, setIndicative] = useState(false);
	const [sort, setSort] = useState('name');
	const [priceItem, setPriceItem] = useState<ArticleGetDto | null>(null);
	const [limit, setLimit] = useState(40);
	const categories = [...new Set(data.map(item => item.categoryName))].sort(
		collator.compare,
	);
	const terms = normalizeWords(query).split(' ');
	const matches = data.filter(item => {
		if (rayon && item.categoryName !== rayon) return false;
		const words = normalizeWords(
			item.name + ' ' + item.categoryName + ' ' + item.unit,
		);
		return terms.every(term => words.includes(term));
	});
	const noPhoto = (a: ArticleGetDto) => isPhotoPending(imageUrl(a.image));
	const shown = matches
		.filter(
			a =>
				(!missingPhoto || noPhoto(a)) && (!indicative || !hasShopPrice(a)),
		)
		.sort((a, b) => {
			if (sort === 'price') return a.price - b.price;
			if (sort === 'desc') return b.price - a.price;
			if (sort === 'rayon')
				return (
					collator.compare(a.categoryName, b.categoryName) ||
					collator.compare(a.name, b.name)
				);
			if (sort === 'newest')
				return (b.version || '').localeCompare(a.version || '');
			return collator.compare(a.name, b.name);
		});
	return (
		<section aria-label="Articles en ligne">
			<div className="grid gap-2 grid-cols-2 lg:grid-cols-[minmax(16rem,1fr)_12rem_13rem]">
				<label className="col-span-2 lg:col-span-1 flex min-w-0 items-center gap-2 pl-3 border rounded-md bg-white focus-within:ring-2 ring-stone-600">
					<Search className="size-5 shrink-0 text-stone-500" aria-hidden />
					<input
						type="search"
						className="w-full min-w-0 h-11 pr-2 bg-transparent outline-none placeholder:text-stone-600"
						aria-label="Rechercher un produit"
						placeholder="Rechercher un produit…"
						value={query}
						onChange={event => {
							setQuery(event.target.value);
							setLimit(40);
						}}
					/>
				</label>
				<select
					className={selectClass}
					value={rayon}
					aria-label="Filtrer par rayon"
					onChange={event => {
						setRayon(event.target.value);
						setLimit(40);
					}}>
					<option value="">Tous rayons</option>
					{categories.map(name => (
						<option key={name} value={name}>
							{rayonName(name)}
						</option>
					))}
				</select>
				<select
					className={selectClass}
					value={sort}
					aria-label="Trier les produits"
					onChange={event => setSort(event.target.value)}>
					<option value="name">Nom de A à Z</option>
					<option value="rayon">Par rayon</option>
					<option value="newest">Plus récents</option>
					<option value="price">Prix croissant</option>
					<option value="desc">Prix décroiss.</option>
				</select>
			</div>
			<div className="flex flex-wrap gap-x-5 text-sm mt-2">
				<label className="min-h-11 flex items-center gap-2">
					<input
						type="checkbox"
						checked={missingPhoto}
						onChange={e => {
							setMissingPhoto(e.target.checked);
							setLimit(40);
						}}
					/>
					Sans photo ({matches.filter(noPhoto).length})
				</label>
				<label className="min-h-11 flex items-center gap-2">
					<input
						type="checkbox"
						checked={indicative}
						onChange={e => {
							setIndicative(e.target.checked);
							setLimit(40);
						}}
					/>
					Prix indicatifs ({matches.filter(a => !hasShopPrice(a)).length})
				</label>
			</div>
			<div className="flex gap-2 justify-between items-center py-4 text-sm text-stone-600">
				<p role="status" className="font-bold shrink-0">
					{shown.length} produit{shown.length === 1 ? '' : 's'}
				</p>
				<p className="text-right">
					Touchez le nom ou le prix pour le modifier.
				</p>
			</div>
			<ul className="divide-y border-y">
				{shown.slice(0, limit).map(article => {
					const thumbnail = imageUrl(article.image);
					return (
						<li
							key={article.id}
							className="flex min-w-0 items-center justify-between gap-2 py-2.5 hover:bg-stone-50">
							<button
								type="button"
								aria-label={'Modifier la fiche ' + article.name}
								onClick={() => onEdit(article)}
								className="group flex items-center text-left gap-2 min-w-0 grow rounded-md sm:gap-4 focus-visible:outline-stone-700">
								<span className="relative hidden min-[350px]:grid size-12 sm:size-14 shrink-0 place-items-center rounded-md bg-stone-100 text-stone-600 overflow-hidden">
									{isPhotoPending(thumbnail) ? (
										<Camera size={19} aria-hidden />
									) : (
										<ShopImage
											alt=""
											src={thumbnail}
											fill
											sizes="56px"
											className="object-cover"
										/>
									)}
								</span>
								<span className="min-w-0 grow [overflow-wrap:anywhere] block sm:grid sm:grid-cols-[2fr_1fr] sm:items-center gap-2">
									<span className="block text-[15px] sm:text-base font-bold group-hover:underline">
										{article.name}
									</span>
									<span className="text-sm text-stone-600">
										{rayonName(article.categoryName)}
									</span>
								</span>
								<span className="hidden lg:inline-flex text-sm font-bold text-stone-700 group-hover:underline mr-5">
									Modifier la fiche
								</span>
							</button>
							<button
								type="button"
								aria-label={
									'Modifier le prix de ' +
									article.name +
									' · ' +
									formatPrice(article.price) +
									' / ' +
									article.unit
								}
								className="shrink-0 flex items-center justify-end gap-2 bg-[#f7f3ec] rounded-md min-h-12 px-2.5 py-1 text-right hover:bg-[#ede5d7] focus-visible:outline-stone-700"
								onClick={() => setPriceItem(article)}>
								<span className="block font-bold tabular-nums min-w-16 text-sm sm:text-base">
									{formatPrice(article.price)}
									<span className="block text-xs text-stone-700 font-medium max-w-24 break-words">
										/ {cleanUnit(article.unit)}
									</span>
								</span>
								<Pencil aria-hidden className="size-4 text-stone-700" />
							</button>
						</li>
					);
				})}
			</ul>
			{shown.length > limit && (
				<Button
					variant="outline"
					className="mt-4 min-h-11 w-full"
					onClick={() => setLimit(n => n + 40)}>
					Afficher la suite
				</Button>
			)}
			{!shown.length && (
				<div className="text-center py-7 space-y-3">
					<p>
						{data.length
							? 'Aucun produit ne correspond à ces filtres.'
							: 'Le catalogue est vide.'}
					</p>
					{!!data.length && (
						<Button
							variant="outline"
							onClick={() => {
								setRayon('');
								setQuery('');
							}}>
							Effacer les filtres
						</Button>
					)}
				</div>
			)}
			{priceItem && (
				<PriceDialog article={priceItem} close={() => setPriceItem(null)} />
			)}
		</section>
	);
}

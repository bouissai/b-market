'use client';
import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogDescription,
} from '@/components/ui/dialog';
import {
	cleanUnit,
	parsePrice,
	priceText,
	validSaleUnit,
	poultryUnitMessage,
} from '@/lib/article-admin';
import { rayonName } from '@/lib/rayons';
import { extractPublicId } from '@/lib/helpers/extractPublicId';
import { useArticleStore } from '@/store/useArticleStore';
import { useCategoryStore } from '@/store/useCategoryStore';
import { useImageStore } from '@/store/useImageStore';
import type { ArticleGetDto } from '@/types/article';
import { ArticleImage } from './article-image';

const selectClass =
	'min-h-11 w-full mt-1 border rounded-md bg-white px-2 text-base font-normal';
const commonUnits = ['kg', 'pièce', '100g', '250g', '500g'];
export function ArticleForm({
	article,
	onSaved,
}: {
	article: ArticleGetDto | null;
	onSaved: (message: string) => void;
}) {
	const {
		categories,
		fetchCategories,
		isLoading,
		error: categoryError,
	} = useCategoryStore();
	const { updateArticle, addArticle, setSelectedArticle } = useArticleStore();
	const { defaultImageUrl, deleteImage } = useImageStore();
	const [busy, setBusy] = useState(false);
	const [uploading, setUploading] = useState(false);
	const [issue, setIssue] = useState('');
	const [amount, setAmount] = useState(
		article ? priceText(article.price) : '',
	);
	const [category, setCategory] = useState(article?.categoryId || '');
	const [image, setImage] = useState(article?.image || defaultImageUrl);
	const [uploads, setUploads] = useState<string[]>([]);
	const initial = cleanUnit(article?.unit || 'kg');
	const [measure, setMeasure] = useState(
		commonUnits.includes(initial) ? initial : 'other',
	);
	const [custom, setCustom] = useState(
		commonUnits.includes(initial) ? '' : initial,
	);
	const price = parsePrice(amount);
	const unit = measure === 'other' ? cleanUnit(custom) : measure;
	useEffect(() => {
		void fetchCategories();
	}, [fetchCategories]);
	async function discardImages(urls: string[], kept?: string) {
		for (const url of new Set(urls)) {
			if (!url || url === kept) continue;
			const id = extractPublicId(url, defaultImageUrl);
			if (id) await deleteImage(id);
		}
	}
	function close(remove = false) {
		if (busy) return;
		setSelectedArticle(remove ? article : null, remove ? 'delete' : null);
		void discardImages(uploads, article?.image);
	}
	async function save(form: HTMLFormElement) {
		if (busy || uploading) return;
		const fields = new FormData(form);
		const name = String(fields.get('name') || '').trim();
		const description = String(fields.get('description') || '').trim();
		const rayon = categories.find(c => c.id === category);
		if (!name || !unit || !rayon) {
			setIssue('Vérifiez le nom du produit, le rayon et l’unité.');
			return;
		}
		if (!validSaleUnit({ name, unit })) {
			setIssue(poultryUnitMessage);
			return;
		}
		if (!price) {
			setIssue('Le prix doit être positif, avec deux décimales au maximum.');
			return;
		}
		setBusy(true);
		setIssue('');
		const data = { name, description, price, image, unit };
		const result = article
			? await updateArticle({
					...data,
					id: article.id,
					categoryName: rayon.name,
					expectedVersion: article.version,
				})
			: await addArticle({ ...data, categoryId: rayon.id });
		if (!result) {
			setIssue(
				useArticleStore.getState().error ||
					'Enregistrement interrompu. Veuillez réessayer.',
			);
			setBusy(false);
			return;
		}
		setSelectedArticle(null, null);
		onSaved(result.name + (article ? ' a été modifié.' : ' a été ajouté.'));
		void discardImages([...uploads, article?.image || ''], image);
	}
	return (
		<Dialog
			open
			onOpenChange={open => {
				if (!open) close();
			}}>
			<DialogContent className="p-0 gap-0 max-h-[94dvh] grid-rows-[auto_minmax(0,1fr)] overflow-hidden sm:max-w-xl">
				<DialogHeader className="text-left border-b px-4 py-4 pr-11">
					<DialogTitle>
						{article ? 'Modifier la fiche' : 'Nouveau produit'}
					</DialogTitle>
					<DialogDescription className="text-stone-700">
						Les modifications seront visibles dans le catalogue.
					</DialogDescription>
				</DialogHeader>
				<form
					className="grid min-h-0 min-w-0 grid-rows-[minmax(0,1fr)_auto]"
					onSubmit={e => {
						e.preventDefault();
						void save(e.currentTarget);
					}}>
					<fieldset
						disabled={busy}
						className="overflow-y-auto overscroll-contain p-4 min-w-0 space-y-4 font-bold text-sm">
						<label className="block">
							Nom du produit
							<Input
								className="mt-1 h-11 bg-white font-normal"
								required
								maxLength={160}
								name="name"
								defaultValue={article?.name}
								placeholder="Ex. Paleron de bœuf"
							/>
						</label>
						<label className="block">
							Rayon
							<select
								required
								className={selectClass}
								value={category}
								onChange={e => setCategory(e.target.value)}>
								<option value="">
									{isLoading ? 'Chargement…' : 'Choisir un rayon'}
								</option>
								{categories.map(c => (
									<option key={c.id} value={c.id}>
										{rayonName(c.name)}
									</option>
								))}
							</select>
						</label>
						{categoryError && (
							<button
								type="button"
								className="text-red-800 underline"
								onClick={() => fetchCategories()}>
								Recharger les rayons
							</button>
						)}
						<div className="grid grid-cols-2 gap-3">
							<label>
								Prix TTC (€{unit && ' / ' + unit})
								<Input
									className="mt-1 h-11 bg-white font-bold tabular-nums"
									required
									inputMode="decimal"
									placeholder="0,00"
									value={amount}
									onChange={e => setAmount(e.target.value)}
								/>
							</label>
							<label>
								Unité de vente
								<select
									className={selectClass}
									value={measure}
									onChange={e => setMeasure(e.target.value)}>
									{commonUnits.map(u => (
										<option key={u} value={u}>
											{u}
										</option>
									))}
									<option value="other">Autre</option>
								</select>
							</label>
						</div>
						{measure === 'other' && (
							<label className="block">
								Conditionnement
								<Input
									required
									maxLength={40}
									className="mt-1 h-11 bg-white font-normal"
									placeholder="Ex. 150 g"
									value={custom}
									onChange={e => setCustom(e.target.value)}
								/>
							</label>
						)}
						<p className="font-normal text-stone-600">
							{unit === 'kg'
								? 'Au kilo, les clients choisissent leur poids par tranches de 250 g.'
								: 'Les pièces et les sachets se réservent en quantités entières.'}
						</p>
						<label className="block">
							Description et informations alimentaires
							<Textarea
								name="description"
								rows={3}
								className="mt-1 text-base font-normal bg-white"
								maxLength={5000}
								defaultValue={article?.description}
								placeholder="Ingrédients, ALLERGÈNES, origine, conservation et conditionnement selon le produit et le lot."
							/>
						</label>
						<details className="border-y font-normal">
							<summary className="cursor-pointer py-3 font-semibold">
								{image === defaultImageUrl
									? 'Ajouter une photo'
									: 'Modifier la photo'}
							</summary>
							<div className="pb-3">
								<ArticleImage
									imageUrl={image}
									setImageUrl={setImage}
									onUploadSuccess={url =>
										setUploads(list => [...list, url])
									}
									onUploading={setUploading}
								/>
							</div>
						</details>
						{article && (
							<button
								type="button"
								className="flex items-center gap-2 min-h-11 text-red-800"
								onClick={() => close(true)}>
								<Trash2 aria-hidden className="size-4" /> Supprimer ce
								produit
							</button>
						)}
					</fieldset>
					<div className="border-t py-3 px-4">
						{issue && (
							<p role="alert" className="text-sm text-red-800 mb-3">
								{issue}
							</p>
						)}
						<div className="flex flex-wrap gap-2 justify-end">
							<Button
								variant="outline"
								type="button"
								className="min-h-11"
								disabled={busy}
								onClick={() => close()}>
								Annuler
							</Button>
							<Button
								disabled={
									busy || uploading || isLoading || !!categoryError
								}
								className="min-h-11"
								type="submit">
								{busy
									? 'Enregistrement…'
									: article
										? 'Enregistrer'
										: 'Publier'}
							</Button>
						</div>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}

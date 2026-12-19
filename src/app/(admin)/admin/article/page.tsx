'use client';

import { useEffect, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { ArticleForm } from '@/components/admin/articleAdmin/article-form';
import { ArticleTable } from '@/components/admin/articleAdmin/article-table';
import { ArticleSuggestions } from '@/components/admin/articleAdmin/article-suggestions';
import { CsvImportExportPanel } from '@/components/admin/csv-import-export-panel';
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useArticleStore } from '@/store/useArticleStore';

export default function ArticlePage() {
	const {
		articles,
		isLoading,
		selectedArticle,
		mode,
		setSelectedArticle,
		fetchArticles,
		deleteArticle,
		error,
	} = useArticleStore();
	const [notice, setNotice] = useState('');
	const [busy, setBusy] = useState(false);
	const [loaded, setLoaded] = useState(false);

	useEffect(() => {
		void fetchArticles().then(() => setLoaded(true));
	}, [fetchArticles]);

	async function handleDelete() {
		if (busy) return;
		setBusy(true);
		const success = await deleteArticle();
		setBusy(false);
		if (success) setNotice('Produit supprimé.');
		setSelectedArticle(null, null);
	}

	return (
		<div className="w-full max-w-6xl mx-auto px-4 sm:px-7 py-6">
			<header className="flex flex-wrap items-center justify-between gap-3">
				<h1 className="text-3xl tracking-tight font-extrabold">Produits</h1>
				<Button
					className="min-h-11 px-4"
					onClick={() => {
						setNotice('');
						setSelectedArticle(null, 'new');
					}}>
					<Plus aria-hidden />
					Ajouter
				</Button>
			</header>
			<div className="flex flex-wrap items-center gap-x-3 gap-y-2 py-4">
				<ArticleSuggestions
					onDone={message => {
						setNotice(message);
						void fetchArticles();
					}}
				/>
				<details className="group">
					<summary className="cursor-pointer min-h-11 py-3 text-sm font-semibold text-stone-700">
						Fichiers CSV
					</summary>
					<div className="py-2">
						<CsvImportExportPanel
							title="Import CSV des articles"
							description="Prévisualisez les créations et mises à jour avant de modifier le catalogue."
							endpoint="/api/admin/csv/articles"
							onImported={() => fetchArticles()}
						/>
					</div>
				</details>
			</div>
			{notice && (
				<p
					role="status"
					className="py-3 px-4 rounded-md text-emerald-950 bg-emerald-50 mb-4">
					{notice}
				</p>
			)}
			{error && !mode && (
				<div
					role="alert"
					className="mb-4 p-3 text-sm bg-red-50 text-red-900 flex flex-wrap items-center gap-2">
					{error}
					<Button
						onClick={() => fetchArticles()}
						className="min-h-11"
						variant="outline">
						<RefreshCw aria-hidden /> Actualiser
					</Button>
				</div>
			)}
			{!loaded || isLoading ? (
				<p role="status">Chargement des produits…</p>
			) : (
				<ArticleTable
					data={articles}
					onEdit={item => {
						setNotice('');
						setSelectedArticle(item, 'edit');
					}}
				/>
			)}
			{(mode === 'new' || mode === 'edit') && (
				<ArticleForm
					article={selectedArticle}
					onSaved={message => setNotice(message)}
				/>
			)}
			<AlertDialog
				open={mode === 'delete' && !!selectedArticle}
				onOpenChange={open => {
					if (!open && !busy) setSelectedArticle(null, null);
				}}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle className="break-words">
							Supprimer « {selectedArticle?.name} » ?
						</AlertDialogTitle>
						<AlertDialogDescription>
							Cette action retire définitivement le produit du catalogue
							et le dissocie des recettes liées.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter className="gap-2">
						<AlertDialogCancel disabled={busy}>Annuler</AlertDialogCancel>
						<Button
							disabled={busy}
							className="bg-red-800 hover:bg-red-900 text-white min-h-11"
							onClick={handleDelete}>
							{busy ? 'Suppression…' : 'Supprimer'}
						</Button>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}

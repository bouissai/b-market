'use client';

import { CategoryForm } from '@/components/admin/categoryAdmin/categoryForm';
import { CategoryTable } from '@/components/admin/categoryAdmin/categoryTable';
import { Loading } from '@/components/loading';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useCategoryStore } from '@/store/useCategoryStore';
import { Category } from '@/types/category';
import { useEffect } from 'react';

export default function CategoryPage() {
	const { toast } = useToast();
	const {
		categories,
		isLoading,
		selectedCategory,
		mode,
		isFormOpen,
		fetchCategories,
		setSelectedCategory,
		setIsFormOpen,
		addCategory,
		updateCategory,
		deleteCategory,
	} = useCategoryStore();

	useEffect(() => {
		fetchCategories();
	}, [fetchCategories]);

	if (isLoading) {
		return <Loading />;
	}

	const handleDelete = async () => {
		const success = await deleteCategory();
		if (success) {
			toast({
				title: 'Succès',
				description: 'Catégorie supprimée avec succès',
			});
		}
	};

	return (
		<div className="w-full max-w-5xl mx-auto px-4 sm:px-7 py-6">
			<header className="flex flex-wrap gap-3 items-center justify-between">
				<h1 className="text-3xl tracking-tight font-extrabold">Rayons</h1>
				<Button
					className="min-h-11"
					onClick={() => {
						setIsFormOpen(true);
						setSelectedCategory(null, 'new');
					}}>
					Ajouter un rayon
				</Button>
			</header>
			<CategoryTable
				data={categories}
				onEdit={category => {
					setIsFormOpen(true);
					setSelectedCategory(category, 'edit');
				}}
				onDelete={category => {
					setSelectedCategory(category, 'delete');
				}}
			/>

			{isFormOpen && (
				<CategoryForm
					category={selectedCategory}
					onCloseAction={() => setIsFormOpen(false)}
					onSaveAction={(newCategory: Category) => {
						if (mode === 'edit') {
							updateCategory(newCategory);
						} else {
							addCategory(newCategory);
						}
						setIsFormOpen(false);
					}}
				/>
			)}
			<AlertDialog
				open={mode === 'delete'}
				onOpenChange={isOpen => {
					if (!isOpen) setSelectedCategory(null, null);
				}}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>
							Supprimer le rayon « {selectedCategory?.name} » ?
						</AlertDialogTitle>
						<AlertDialogDescription>
							Cette action ne peut pas être annulée. Cela supprimera
							définitivement la catégorie.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel
							onClick={() => setSelectedCategory(null, null)}>
							Annuler
						</AlertDialogCancel>
						<AlertDialogAction onClick={handleDelete}>
							Supprimer
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}

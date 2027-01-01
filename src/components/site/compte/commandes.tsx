'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { OrderCard } from '@/components/site/compte/order-card';
import { OrderStatus, type OrderDetailsDTO } from '@/types/order';

export function Commandes({
	ordersDetails,
}: {
	ordersDetails: OrderDetailsDTO[];
}) {
	const [searchTerm, setSearchTerm] = useState('');
	const [filter, setFilter] = useState('all');
	const query = searchTerm.trim().toLowerCase();
	const filtered = ordersDetails
		.filter(
			order =>
				(filter === 'all' || filter === order.status) &&
				(order.id.toString().includes(query) ||
					[
						...order.items,
						...(order.unavailableItems ?? []),
						...(order.replacements ?? []).flatMap(r => [
							r.original,
							r.replacement,
						]),
					].some(item => item.name.toLowerCase().includes(query))),
		)
		.sort(
			(a, b) =>
				Number(b.status === 'AWAITING_CUSTOMER') -
				Number(a.status === 'AWAITING_CUSTOMER'),
		);

	return (
		<>
			<h1 className="mb-6 text-3xl font-semibold sm:text-5xl">
				Mes réservations
			</h1>
			{ordersDetails.length > 0 && (
				<div className="mb-8 flex flex-col gap-3 sm:flex-row">
					<Input
						value={searchTerm}
						onChange={event => setSearchTerm(event.target.value)}
						type="search"
						aria-label="Recherche par numéro ou produit"
						placeholder="Numéro ou nom du produit"
					/>
					<select
						className="h-10 rounded-md border bg-background px-3 text-sm"
						aria-label="Filtrer par statut"
						value={filter}
						onChange={event => setFilter(event.target.value)}>
						<option value="all">Tous les statuts</option>
						{Object.entries(OrderStatus).map(([key, status]) => (
							<option key={key} value={key}>
								{status.status}
							</option>
						))}
					</select>
				</div>
			)}
			<div className="space-y-5">
				{filtered.map(order => (
					<OrderCard key={order.id} order={order} />
				))}
				{!filtered.length && (
					<p role="status">
						{ordersDetails.length
							? 'Aucune réservation ne correspond à cette recherche.'
							: 'Vous n’avez pas encore de réservation.'}
					</p>
				)}
				<Button asChild variant="outline">
					<Link href="/products">Parcourir les produits</Link>
				</Button>
			</div>
		</>
	);
}

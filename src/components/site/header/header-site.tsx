'use client';
import { Menu, Phone, X } from 'lucide-react';
import { Brand } from '@/components/brand';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { BUSINESS_INFO, PHONE_LINK } from '@/lib/site-seo';
import { Cart } from './cart';
import { ProfileButton } from './profile-button';

const menu = [
	['/', 'Accueil'],
	['/products', 'Nos produits'],
	['/rotisserie', 'Rôtisserie'],
	['/recipes', 'Recettes'],
	['/events', 'Événements'],
	['/contact', 'Contact'],
];

export function HeaderSite() {
	const [open, setOpen] = useState(false);
	const pathname = usePathname();
	const router = useRouter();
	const trigger = useRef<HTMLButtonElement>(null);
	const navigation = useRef<HTMLElement>(null);

	// Sur mobile, le bouton vient après les liens dans l’ordre du document.
	useEffect(() => {
		if (open) navigation.current?.querySelector('a')?.focus();
	}, [open]);

	return (
		<header
			className="shop-header sticky top-0 z-40"
			onKeyDown={e => {
				if (e.key === 'Escape' && open) {
					setOpen(false);
					trigger.current?.focus();
				}
			}}
			onBlur={e => {
				if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
			}}>
			<div className="shop-width flex items-center justify-between gap-4">
				<Link
					href="/"
					aria-label="B Market, boucherie Bouissa, accueil"
					onClick={() => setOpen(false)}
					className="shrink-0">
					<Brand />
				</Link>
				<nav
					ref={navigation}
					aria-label="Navigation principale"
					id="navigation"
					className={
						open
							? 'shop-menu is-open max-lg:max-h-[calc(100dvh-72px)] max-lg:overflow-y-auto'
							: 'shop-menu'
					}>
					{menu.map(([href, label]) => (
						<Link
							key={href}
							href={href}
							tabIndex={open ? 0 : undefined}
							onClick={() => setOpen(false)}
							aria-current={
								pathname === href || pathname.startsWith(href + '/')
									? 'page'
									: undefined
							}>
							{label}
						</Link>
					))}
				</nav>
				<div className="shop-actions flex items-center">
					<a
						className="shop-phone"
						href={PHONE_LINK}
						aria-label={'Appeler la boutique au ' + BUSINESS_INFO.phone}>
						<Phone aria-hidden size={18} />
						<span className="hidden xl:inline">
							{BUSINESS_INFO.phone}
						</span>
					</a>
					<ProfileButton
						goTo={href => {
							setOpen(false);
							router.push(href);
						}}
					/>
					<Cart />
					<button
						className="lg:hidden grid place-items-center"
						aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
						ref={trigger}
						aria-controls="navigation"
						aria-expanded={open}
						onClick={() => setOpen(!open)}>
						{open ? <X /> : <Menu />}
					</button>
				</div>
			</div>
		</header>
	);
}

import { mailHtml, type MailSection } from './mail-template';
import { pickupPrice } from './shop-prices';
import { linePrice } from '@/lib/quantities';
import type { OrderDetailsDTO, ReplacementLine } from '@/types/order';
import { BUSINESS_INFO, SITE_URL } from './site-seo';
import { CGV_DATE } from './legal';
import { formatPrice } from './reservation';
import { displayQuantity, type MailEvent } from './order-flow';
import { OPEN_DAYS, HOURS_LABEL, CLOSED_DAY } from './opening-hours';

const content = {
	PROPOSAL: [
		'Proposition de remplacement',
		'Un article manque. La boutique vous propose une alternative et attend votre réponse avant de poursuivre la préparation. Ouvrez votre réservation pour examiner la proposition et faire votre choix.',
	],
	SHORTAGE: [
		'Votre choix est nécessaire',
		'Certains articles manquent. La préparation est suspendue. Ouvrez votre réservation pour garder les articles disponibles ou tout annuler sans frais. Nous attendons votre réponse.',
	],
	RECEIVED: [
		'Demande reçue',
		'Nous avons reçu votre demande de réservation sans obligation d’achat. Nous allons vérifier la disponibilité et vous envoyer une confirmation. Attendez l’avis de retrait avant de vous déplacer.',
	],
	PREPARING: [
		'Réservation confirmée',
		'La boutique a confirmé votre réservation. Votre sélection est en préparation. Nous vous enverrons un nouveau message dès qu’elle sera prête.',
	],
	READY: [
		'Votre réservation est prête',
		'Votre sélection est prête à retirer. Présentez votre numéro de réservation à la boutique pendant les heures d’ouverture. Le règlement se fait en caisse.',
	],
	CANCELLED: [
		'Réservation annulée',
		'Votre réservation a été annulée. Aucun paiement en ligne n’a été effectué. Si vous avez une question, contactez la boutique.',
	],
};
const shopAlerts = {
	NEW: [
		'Nouvelle réservation',
		'Une nouvelle réservation attend votre confirmation.',
	],
	ACCEPTED: [
		'Sélection acceptée',
		'Le client souhaite garder les articles disponibles. Vérifiez le bon et confirmez la préparation.',
	],
	REPLACED: [
		'Remplacement accepté',
		'Le client a accepté le remplacement. Vérifiez le bon mis à jour avant de confirmer la préparation.',
	],
	REMOVED: [
		'Article retiré',
		'Le client souhaite garder le reste de sa réservation sans le remplacement. Vérifiez le bon mis à jour avant de confirmer la préparation.',
	],
	DECLINED: [
		'Sélection refusée',
		'Le client a annulé toute sa réservation après le signalement de rupture. Arrêtez la préparation.',
	],
};
function isShopAlert(kind: MailEvent): kind is keyof typeof shopAlerts {
	return Object.hasOwn(shopAlerts, kind);
}

function proposalSections(order: OrderDetailsDTO): MailSection[] {
	const proposal = order.replacements?.find(
		item => item.status === 'PROPOSED',
	);
	if (!proposal) throw new Error('Aucun remplacement en attente.');
	const line = (label: string, item: ReplacementLine) => {
		const quantity = displayQuantity(item.quantity, item.unit);
		const price = formatPrice(item.price) + '/' + item.unit;
		return {
			text: [label, item.name, quantity + ' à ' + price].join(' · '),
			value: formatPrice(linePrice(item.price, item.quantity)),
		};
	};
	const totals = [
		{ text: 'Avant modification', value: formatPrice(proposal.totalBefore) },
		{
			text: 'Accepter le remplacement',
			value: formatPrice(proposal.totalWith),
		},
	];
	if (order.items.length > 1)
		totals.push({
			text: 'Retirer l’article et garder le reste',
			value: formatPrice(proposal.totalWithout),
		});
	totals.push({ text: 'Tout annuler sans frais', value: formatPrice(0) });
	return [
		{
			label: 'Article concerné',
			lines: [
				line('Indisponible', proposal.original),
				line('Proposition', proposal.replacement),
			],
		},
		{
			label: 'Total TTC estimé de la réservation, remises incluses',
			lines: totals,
		},
	];
}

function selectionSections(
	order: OrderDetailsDTO,
	active: boolean,
): MailSection[] {
	const sections: MailSection[] = [];
	const missing = order.unavailableItems ?? [];
	const itemLabel = (item: OrderDetailsDTO['items'][number]) =>
		displayQuantity(item.quantity, item.unit) + ' · ' + item.name;
	if (missing.length)
		sections.push({
			label: 'Articles indisponibles pour cette réservation',
			lines: missing.map(item => ({ text: itemLabel(item) })),
		});
	if (active)
		sections.push({
			label: missing.length ? 'Articles disponibles' : 'Votre sélection',
			lines: order.items.map(item => ({
				text: itemLabel(item),
				value: formatPrice(linePrice(item.price, item.quantity)),
			})),
			total: formatPrice(order.total),
		});
	return sections;
}

function sectionText({ label, lines, total }: MailSection) {
	return [
		label,
		lines
			.map(line => (line.value ? line.text + ' — ' + line.value : line.text))
			.join('\n'),
		...(total ? ['Total TTC estimé, remises incluses — ' + total] : []),
	];
}

export function orderMail(kind: MailEvent, order: OrderDetailsDTO) {
	const number = 'n°' + order.id;
	if (isShopAlert(kind)) {
		const [title, intro] = shopAlerts[kind];
		const summary =
			kind === 'DECLINED'
				? number
				: number + ' · ' + formatPrice(order.total) + ' TTC estimés';
		const href = SITE_URL + '/admin/orders/' + order.id;
		return {
			to: process.env.RECIPIENT_EMAIL || BUSINESS_INFO.email,
			subject: 'B Market · ' + title + ' ' + number,
			text: [intro, summary, href].join('\n\n'),
			html: mailHtml({
				kicker: 'Boutique · ' + summary,
				title,
				intro,
				action: { label: 'Ouvrir le bon', href },
			}),
		};
	}
	const [title, message] = content[kind];
	const active = kind !== 'CANCELLED';
	const awaiting = kind === 'SHORTAGE' || kind === 'PROPOSAL';
	const sections =
		kind === 'PROPOSAL'
			? proposalSections(order)
			: selectionSections(order, active);
	const unavailable = order.unavailableItems ?? [];
	const soldOut = !active && !order.items.length && unavailable.length > 0;
	const intro = soldOut
		? 'Tous les articles demandés sont indisponibles. La boutique a annulé votre réservation sans frais.'
		: message;
	const kicker = 'Réservation ' + number;
	const action = {
		label: awaiting
			? 'Donner ma réponse depuis mon compte'
			: kind === 'RECEIVED'
				? 'Suivi et annulation avant préparation'
				: 'Consulter ma réservation',
		href: SITE_URL + '/order-history/' + order.id,
	};
	const pending = order.replacements?.find(r => r.status === 'PROPOSED');
	const pricing = pickupPrice(
		pending ? [...order.items, pending.replacement] : order.items,
	);
	const notes = active
		? [
				'Les prix TTC sont indicatifs et peuvent varier selon les saisons et les arrivages. ' +
					pricing +
					' Vous décidez de l’achat en boutique.',
				...(awaiting
					? []
					: [
							'Retrait au ' +
								BUSINESS_INFO.address +
								'. ' +
								OPEN_DAYS +
								', ' +
								HOURS_LABEL +
								'. ' +
								CLOSED_DAY +
								'.',
						]),
				'Vérifiez sur place les allergènes et l’origine avant tout achat.',
			]
		: [];
	const conditions =
		kind === 'RECEIVED'
			? 'Conditions de réservation du ' + CGV_DATE
			: undefined;
	return {
		to: order.customerEmail,
		subject: 'B Market · ' + title + ' · ' + number,
		text: [
			'Bonjour,',
			intro,
			kicker,
			...sections.flatMap(sectionText),
			...notes,
			action.label,
			action.href,
			...(conditions ? [conditions + ' — ' + SITE_URL + '/cgv'] : []),
			'B Market · Boucherie Bouissa\n' +
				BUSINESS_INFO.phone +
				' · ' +
				BUSINESS_INFO.email,
		].join('\n\n'),
		html: mailHtml({
			kicker,
			title,
			intro,
			action,
			notes,
			conditions,
			sections,
		}),
	};
}

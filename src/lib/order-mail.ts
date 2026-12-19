import { mailHtml } from './mail-template';
import { linePrice } from '@/lib/quantities';
import type { OrderDetailsDTO } from '@/types/order';
import { BUSINESS_INFO, SITE_URL } from './site-seo';
import { CGV_DATE } from './legal';
import { formatPrice } from './reservation';
import { displayQuantity, type MailEvent } from './order-flow';
import { OPEN_DAYS, HOURS_LABEL, CLOSED_DAY } from './opening-hours';

const content = {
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
	DECLINED: [
		'Sélection refusée',
		'Le client a annulé toute sa réservation après le signalement de rupture. Arrêtez la préparation.',
	],
};
export function orderMail(kind: MailEvent, order: OrderDetailsDTO) {
	const number = 'n°' + order.id;
	if (kind === 'NEW' || kind === 'ACCEPTED' || kind === 'DECLINED') {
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
	const unavailable = order.unavailableItems ?? [];
	const soldOut = !active && !order.items.length && unavailable.length > 0;
	const intro = soldOut
		? 'Tous les articles demandés sont indisponibles. La boutique a annulé votre réservation sans frais.'
		: message;
	const kicker = 'Réservation ' + number;
	const action = {
		label:
			kind === 'SHORTAGE'
				? 'Donner ma réponse depuis mon compte'
				: kind === 'RECEIVED'
					? 'Suivi et annulation avant préparation'
					: 'Consulter ma réservation',
		href: SITE_URL + '/order-history/' + order.id,
	};
	const missing = unavailable.map(item => ({
		text: displayQuantity(item.quantity, item.unit) + ' · ' + item.name,
	}));
	const lines = order.items.map(item => ({
		text: displayQuantity(item.quantity, item.unit) + ' · ' + item.name,
		value: formatPrice(linePrice(item.price, item.quantity)),
	}));
	const total = formatPrice(order.total);
	const notes = active
		? [
				'Les prix TTC sont indicatifs et peuvent varier selon les saisons et les arrivages. Le poids demandé est approximatif. Vous décidez de l’achat après vérification du tarif du jour et de la pesée en boutique.',
				...(kind === 'SHORTAGE'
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
	const missingLabel = 'Articles indisponibles pour cette réservation';
	const itemsLabel = missing.length
		? 'Articles disponibles'
		: 'Votre sélection';
	return {
		to: order.customerEmail,
		subject: 'B Market · ' + title + ' · ' + number,
		text: [
			'Bonjour,',
			intro,
			kicker,
			...(missing.length
				? [missingLabel + '\n' + missing.map(line => line.text).join('\n')]
				: []),
			...(active
				? [
						itemsLabel,
						lines.map(line => line.text + ' — ' + line.value).join('\n'),
						'Total TTC estimé, remises incluses — ' + total,
						...notes,
					]
				: []),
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
			sections: [
				...(missing.length
					? [{ label: missingLabel, lines: missing }]
					: []),
				...(active ? [{ label: itemsLabel, lines, total }] : []),
			],
		}),
	};
}

import { linePrice } from '@/lib/quantities';
import type { OrderDetailsDTO } from '@/types/order';
import { BUSINESS_INFO, SITE_URL } from './site-seo';
import { CGV_VERSION } from './legal';
import { formatPrice } from './reservation';
import { displayQuantity, type MailEvent } from './order-flow';
import { OPEN_DAYS, HOURS_LABEL, CLOSED_DAY } from './opening-hours';

const content = {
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
export function orderMail(kind: MailEvent, order: OrderDetailsDTO) {
	const number = 'n°' + order.id;
	if (kind === 'NEW') {
		return {
			to: process.env.RECIPIENT_EMAIL || BUSINESS_INFO.email,
			subject: 'B Market · Nouvelle réservation ' + number,
			text: [
				'Une nouvelle réservation attend votre confirmation.',
				number + ' · ' + formatPrice(order.total) + ' TTC estimés',
				'Ouvrez la commande pour vérifier les articles et confirmer la préparation.',
				SITE_URL + '/admin/orders/' + order.id,
			].join('\n\n'),
		};
	}
	const [subject, intro] = content[kind];
	const active = kind !== 'CANCELLED';
	return {
		to: order.customerEmail,
		subject: 'B Market · ' + subject + ' · ' + number,
		text: [
			'Bonjour,',
			intro,
			'Réservation ' + number,
			...(active
				? [
						order.items
							.map(
								item =>
									displayQuantity(item.quantity, item.unit) +
									' · ' +
									item.name +
									' — ' +
									formatPrice(linePrice(item.price, item.quantity)),
							)
							.join('\n'),
						'Total TTC estimé, remises incluses — ' +
							formatPrice(order.total),
						'Retrait au ' +
							BUSINESS_INFO.address +
							'. ' +
							OPEN_DAYS +
							', ' +
							HOURS_LABEL +
							'. ' +
							CLOSED_DAY +
							'.',
						'Vérifiez sur place les allergènes, l’origine, le poids et le prix définitif avant tout achat.',
					]
				: []),
			kind === 'RECEIVED'
				? 'Suivi et annulation avant préparation'
				: 'Consulter ma réservation',
			SITE_URL + '/order-history/' + order.id,
			...(kind === 'RECEIVED'
				? [
						'Conditions de réservation du ' +
							CGV_VERSION +
							' — ' +
							SITE_URL +
							'/cgv',
					]
				: []),
			'B Market · Boucherie Bouissa\n' +
				BUSINESS_INFO.phone +
				' · ' +
				BUSINESS_INFO.email,
		].join('\n\n'),
	};
}

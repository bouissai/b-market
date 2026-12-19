import { z } from 'zod';
import { mailHtml } from './mail-template';

const singleLine = (max: number) =>
	z
		.string()
		.trim()
		.min(2)
		.max(max)
		.regex(/^[^\r\n]+$/);
const phone = z
	.string()
	.trim()
	.regex(/^\+?[\d ().-]{8,24}$/);
const base = z.object({
	name: singleLine(100),
	email: z.string().trim().max(254).email(),
	message: z.string().trim().min(10).max(4000),
});
const eventTypes = {
	wedding: 'Mariage',
	family: 'Fête de famille',
	corporate: 'Événement professionnel',
	other: 'Autre',
};

export const contactSchema = z.union([
	base
		.extend({
			subject: singleLine(150),
			phone: phone.or(z.literal('')).optional(),
		})
		.strict(),
	base
		.extend({
			eventType: z.enum(['wedding', 'family', 'corporate', 'other']),
			phone,
			guests: z.string().regex(/^[1-9]\d{0,4}$/),
			date: z.string().date().optional(),
		})
		.strict(),
]);

export function contactMail(data: z.infer<typeof contactSchema>) {
	const quote = 'eventType' in data;
	const details = [
		data.name,
		data.email,
		data.phone,
		...(quote
			? [eventTypes[data.eventType], data.date, data.guests + ' convives']
			: [data.subject]),
	].filter((value): value is string => !!value);
	return {
		replyTo: data.email,
		subject: quote
			? 'B Market — Demande de devis'
			: 'B Market — Demande de contact',
		text: [...details, '\n' + data.message].join('\n'),
		html: mailHtml({
			kicker: 'Message du site',
			title: quote ? 'Demande de devis' : 'Demande de contact',
			intro: 'Utilisez « Répondre » pour écrire directement au client.',
			sections: [
				{
					label: quote
						? 'Coordonnées et événement'
						: 'Coordonnées et objet',
					lines: details.map(text => ({ text })),
				},
				{ label: 'Message du client', lines: [{ text: data.message }] },
			],
		}),
	};
}

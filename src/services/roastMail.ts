import { prisma } from '@/lib/prisma';
import { sendMail } from '@/lib/email';
import { mailHtml } from '@/lib/mail-template';
import { money, roastQty } from '@/lib/rotisserie';
import { BUSINESS_INFO, SITE_URL } from '@/lib/site-seo';
import { relevantAlert } from './rotisserie';
import { parisClock } from '@/lib/opening-hours';

async function deliver(id: string) {
	const rows = await prisma.roastAlert.findMany({
		where: { bookingId: id, sent: false },
	});
	for (const item of rows) {
		const attempt = new Date(),
			kind = item.kind;
		const match = { bookingId: id, kind, sent: false };
		const result = await prisma.roastAlert.updateMany({
			where: {
				...match,
				OR: [
					{ attempt: null },
					{ attempt: { lt: new Date(Date.now() - 120000) } },
					{ failed: true },
				],
			},
			data: { attempt, failed: false },
		});
		if (!result.count) continue;
		const where = { ...match, attempt };
		try {
			const b = await prisma.roastBooking.findUnique({
				where: { id },
				include: {
					user: { select: { email: true } },
					service: { select: { ready: true } },
				},
			});
			if (
				!b ||
				!relevantAlert(kind, b.state) ||
				b.day !== parisClock(new Date()).day
			)
				continue;
			const staff = kind === 'store' || kind === 'release';
			const title =
				kind === 'release'
					? 'Le client a annulé sa réservation'
					: kind === 'store'
						? 'Nouvelle réservation de poulet rôti'
						: kind === 'cancel'
							? 'Votre réservation est annulée'
							: kind === 'ready'
								? 'Votre retrait est prêt'
								: 'Votre réservation est confirmée';
			const url = SITE_URL + (staff ? '/admin/rotisserie' : '/rotisserie');
			const intro =
				roastQty(b.qty) +
				' · ' +
				b.day.split('-').reverse().join('/') +
				' à ' +
				b.pickup.replace(':', ' h ') +
				'.';
			const notes = staff
				? [
						'Le stock a été actualisé. Retrouvez le détail dans la rôtisserie.',
					]
				: kind === 'cancel'
					? ['Aucun montant à régler.']
					: [
							'Montant TTC estimé de ' +
								money(b.priceCents * b.qty) +
								'. Achat sans engagement au tarif du jour. Règlement en boutique.',
							b.service.ready
								? 'Votre commande est prête. Venez à l’heure prévue.'
								: 'Nous vous préviendrons à la fin de la cuisson.',
							BUSINESS_INFO.address + ' · ' + BUSINESS_INFO.phone,
						];
			const to = staff
				? process.env.RECIPIENT_EMAIL || BUSINESS_INFO.email
				: b.user?.email;
			if (!to) throw Error();
			await sendMail({
				to,
				subject: 'B Market · Rôtisserie · ' + title,
				text: [title, intro, ...notes, url].join('\n\n'),
				html: mailHtml({
					kicker: 'Rôtisserie · B Market',
					title,
					intro,
					notes,
					action: {
						label: staff
							? 'Ouvrir la rôtisserie'
							: 'Voir la réservation du jour',
						href: url,
					},
				}),
			});
			await prisma.roastAlert.updateMany({ where, data: { sent: true } });
		} catch {
			await prisma.roastAlert.updateMany({ where, data: { failed: true } });
		}
	}
}
export async function notifyRoast(ids: string[]) {
	for (let i = 0; i < ids.length; i += 3)
		await Promise.allSettled(ids.slice(i, i + 3).map(deliver));
}

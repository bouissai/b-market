import nodemailer from 'nodemailer';
import { z } from 'zod';
import { BUSINESS_INFO, SITE_URL } from './site-seo';
import { mailHtml } from './mail-template';

interface Mail {
	to: string;
	subject: string;
	text: string;
	html: string;
	replyTo?: string;
}

export async function sendMail(message: Mail) {
	const {
		EMAIL_SERVER_HOST: host,
		EMAIL_SERVER_USER: user,
		EMAIL_SERVER_PASSWORD: pass,
		EMAIL_FROM: from,
	} = process.env;
	const port = Number(process.env.EMAIL_SERVER_PORT);
	if (
		!z.email().safeParse(message.to).success ||
		!host ||
		!user ||
		!pass ||
		!from ||
		!Number.isInteger(port) ||
		port < 1 ||
		port > 65535
	) {
		throw new Error('Messagerie non configurée.');
	}
	const transport = nodemailer.createTransport({
		host,
		port,
		auth: { user, pass },
		secure: port === 465,
		requireTLS: true,
		tls: { minVersion: 'TLSv1.2' },
		disableFileAccess: true,
		disableUrlAccess: true,
		connectionTimeout: 10000,
		greetingTimeout: 10000,
		socketTimeout: 15000,
	});
	const replyTo =
		message.replyTo || process.env.RECIPIENT_EMAIL || BUSINESS_INFO.email;
	if (!z.email().safeParse(replyTo).success)
		throw new Error('Adresse de réponse invalide.');
	await transport.sendMail({ ...message, from, replyTo });
}

const warning =
	'Si vous n’êtes pas à l’origine de cette demande, ignorez ce message. Ne communiquez ce lien à personne.';

export async function sendLoginCode(email: string, code: string) {
	const intro =
		'Saisissez ce code dans la fenêtre de connexion de B Market. Il est valable 10 minutes, pour une seule connexion.';
	const note =
		'Ne donnez ce code à personne, même à la boutique. Si vous n’avez pas demandé ce code, changez votre mot de passe depuis bmarket.fr.';
	await sendMail({
		to: email,
		subject: 'B Market · Votre code de connexion',
		text: [intro, code, note].join('\n\n'),
		html: mailHtml({
			kicker: 'Connexion sécurisée',
			title: 'Votre code de connexion',
			intro,
			code,
			notes: [note],
		}),
	});
}

export async function sendVerificationEmail({
	email,
	token,
}: {
	email: string;
	token: string;
	firstname: string;
	lastname: string;
}) {
	const url = new URL(
		'/verify-email',
		process.env.AUTH_URL || process.env.NEXTAUTH_URL || SITE_URL,
	);
	url.hash = new URLSearchParams({ token }).toString();
	const intro =
		'Pour confirmer votre adresse et choisir votre mot de passe B Market, ouvrez ce lien personnel dans les 24 heures.';
	try {
		await sendMail({
			to: email,
			subject:
				'B Market — Confirmez votre adresse et choisissez votre mot de passe',
			text: ['Bonjour,', intro, url.href, warning].join('\n\n'),
			html: mailHtml({
				kicker: 'Mon compte',
				title: 'Choisissez votre mot de passe',
				intro,
				action: { label: 'Choisir mon mot de passe', href: url.href },
				notes: [warning],
			}),
		});
		return { success: true };
	} catch {
		return { success: false };
	}
}

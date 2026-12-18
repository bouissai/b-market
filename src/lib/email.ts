import nodemailer from 'nodemailer';
import { z } from 'zod';
import { BUSINESS_INFO, SITE_URL } from './site-seo';

interface Mail {
	to: string;
	subject: string;
	text: string;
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
	try {
		await sendMail({
			to: email,
			subject:
				'B Market — Confirmez votre adresse et choisissez votre mot de passe',
			text: [
				'Bonjour,',
				'Pour confirmer votre adresse et choisir votre mot de passe B Market, ouvrez ce lien personnel dans les 24 heures.',
				url.href,
				'Si vous n’êtes pas à l’origine de cette demande, ignorez ce message. Ne communiquez ce lien à personne.',
			].join('\n\n'),
		});
		return { success: true };
	} catch {
		return { success: false };
	}
}

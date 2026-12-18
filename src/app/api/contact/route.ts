import { contactMail, contactSchema } from '@/lib/contact';
import { sendMail } from '@/lib/email';
import { BUSINESS_INFO } from '@/lib/site-seo';

export async function POST(request: Request) {
	if (
		request.headers.get('content-type')?.split(';')[0].trim() !==
		'application/json'
	) {
		return Response.json(
			{ message: 'Format non pris en charge.' },
			{ status: 415 },
		);
	}
	const result = contactSchema.safeParse(
		await request.json().catch(() => null),
	);
	if (!result.success) {
		return Response.json(
			{ message: 'Vérifiez les champs du formulaire.' },
			{ status: 400 },
		);
	}
	try {
		await sendMail({
			to: process.env.RECIPIENT_EMAIL || BUSINESS_INFO.email,
			...contactMail(result.data),
		});
		return Response.json({ success: true });
	} catch {
		return Response.json(
			{
				message:
					'Envoi indisponible. Vous pouvez nous joindre au ' +
					BUSINESS_INFO.phone +
					'.',
			},
			{ status: 503 },
		);
	}
}

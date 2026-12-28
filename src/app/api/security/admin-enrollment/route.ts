import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { z } from 'zod';
import { beginAdminEnrollment } from '@/services/adminMfa';
import { LoginStep } from '@/services/loginCode';
import { verifyPassword } from '@/services/loginPassword';
import { signInSchema } from '@/types/user';

const account = signInSchema.pick({ email: true, password: true });
const input = z.union([
	account
		.extend({ loginCode: signInSchema.shape.loginCode.unwrap() })
		.strict(),
	account
		.extend({
			recoveryCode: z
				.string()
				.max(40)
				.regex(/^[0-9a-f]{5}(?:[- ]?[0-9a-f]{5}){3}$/i),
		})
		.strict(),
]);

function reply(body: object, status = 200) {
	return NextResponse.json(body, {
		status,
		headers: {
			'Cache-Control': 'private, no-store',
			'Referrer-Policy': 'no-referrer',
			'X-Robots-Tag': 'noindex, nofollow',
		},
	});
}

// Le proxy impose en plus l'origine du site et le quota par adresse.
export async function POST(request: Request) {
	if (
		request.headers
			.get('content-type')
			?.split(';')[0]
			.trim()
			.toLowerCase() !== 'application/json'
	)
		return reply({ code: 'setup_expired' }, 415);
	const parsed = input.safeParse(await request.json().catch(() => null));
	if (!parsed.success) return reply({ code: 'setup_expired' }, 400);
	try {
		const { email, password, ...proof } = parsed.data;
		const user = await verifyPassword(email, password);
		if (!user?.isAdmin) return reply({ code: 'setup_expired' }, 401);
		const { uri, ...data } = await beginAdminEnrollment(user, proof);
		// L'URI de provisionnement ne doit jamais être envoyée à un service de QR externe.
		const qr = await QRCode.toDataURL(uri, {
			errorCorrectionLevel: 'M',
			margin: 4,
			width: 360,
		});
		return reply({ ...data, qr });
	} catch (error) {
		if (error instanceof LoginStep)
			return reply(
				{ code: error.code },
				error.code === 'code_locked' ? 429 : 403,
			);
		return reply({ code: 'code_unavailable' }, 503);
	}
}

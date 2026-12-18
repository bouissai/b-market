import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { allowedOrigin, clientKey, createLimiter } from '@/lib/request-policy';
import { SITE_URL } from '@/lib/site-seo';

const retryAfter = createLimiter();
const isDev = process.env.NODE_ENV !== 'production';
const privatePath =
	/^\/(?:api|admin|auth|verify-email|checkout|confirmation|account-infos|order-history)(?:\/|$)/;

function protectApi(req: NextRequest, path: string) {
	const reject = (status: number, message: string) =>
		NextResponse.json({ message }, { status });
	if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
		const expected = new URL(
			process.env.AUTH_URL ||
				process.env.NEXTAUTH_URL ||
				(isDev ? req.nextUrl.origin : SITE_URL),
		).origin;
		if (!allowedOrigin(req.headers, expected))
			return reject(403, 'Origine non autorisée.');
		const size = Number(req.headers.get('content-length'));
		const maxSize =
			path === '/api/cloudinary'
				? 6 * 1024 * 1024
				: path.startsWith('/api/admin/csv/')
					? 1100000
					: path === '/api/contact'
						? 24000
						: 256000;
		if (size > maxSize) return reject(413, 'Envoi trop volumineux.');
		if (req.body && !req.headers.has('content-length'))
			return reject(411, 'Taille de la requête requise.');
		const delay = retryAfter(
			path,
			clientKey(req.headers, process.env.TRUST_PROXY === 'true'),
		);
		if (delay) {
			const res = reject(
				429,
				'Trop de tentatives. Réessayez dans quelques minutes.',
			);
			res.headers.set('Retry-After', String(delay));
			return res;
		}
	}
	return NextResponse.next();
}

export function proxy(req: NextRequest) {
	const path = req.nextUrl.pathname;
	if (path.startsWith('/api/')) {
		const res = protectApi(req, path);
		res.headers.set('Cache-Control', 'private, no-store');
		res.headers.set('X-Robots-Tag', 'noindex, nofollow');
		return res;
	}

	// Aucune Server Action sur les pages. Les formulaires passent par /api/.
	if (req.method !== 'GET' && req.method !== 'HEAD') {
		return new NextResponse(null, {
			status: req.method === 'OPTIONS' ? 204 : 405,
			headers: { Allow: 'GET, HEAD, OPTIONS', 'Cache-Control': 'no-store' },
		});
	}

	const nonce = randomBytes(18).toString('base64');
	const csp = [
		"default-src 'self'",
		`script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
		"style-src 'self' 'unsafe-inline'",
		"img-src 'self' data: blob: https://res.cloudinary.com https://images.unsplash.com",
		"font-src 'self'",
		"connect-src 'self'" + (isDev ? ' ws: wss:' : ''),
		"object-src 'none'",
		"frame-ancestors 'none'",
		"frame-src 'none'",
		"base-uri 'none'",
		"form-action 'self'",
	].join('; ');
	const headers = new Headers(req.headers);
	headers.set('Content-Security-Policy', csp);
	headers.set('x-nonce', nonce);
	headers.set('x-bmarket-path', path);
	const res = NextResponse.next({ request: { headers } });
	res.headers.set('Content-Security-Policy', csp);
	if (privatePath.test(path)) {
		res.headers.set('X-Robots-Tag', 'noindex, nofollow');
		res.headers.set('Cache-Control', 'private, no-store');
	}
	return res;
}

export const config = {
	matcher: [
		'/((?!_next/|images/|favicon.ico|icon.png|apple-touch-icon.png|robots.txt|sitemap.xml).*)',
	],
};

import { createHmac, randomBytes } from 'node:crypto';
import { isIP } from 'node:net';

const limits: Record<string, number> = {
	'/api/contact': 5,
	'/api/admin/grants': 8,
	'/api/audience': 180,
	'/api/rotisserie': 16,
	'/api/auth/register': 5,
	'/api/auth/reset-password': 5,
	'/api/auth/verify-email': 12,
	'/api/auth/callback/credentials': 15,
	'/api/security/admin-enrollment': 10,
	'/api/users/me': 15,
	'/api/orders': 12,
	'/api/promo-codes/validate': 30,
	'/api/cloudinary': 45,
};

export function allowedOrigin(headers: Headers, expected: string) {
	const site = headers.get('sec-fetch-site');
	if (site && site !== 'same-origin' && site !== 'none') return false;
	const origin = headers.get('origin');
	if (origin) return origin === expected;
	try {
		return new URL(headers.get('referer') ?? '').origin === expected;
	} catch {
		return false;
	}
}

// Un seul reverse proxy de confiance doit remplacer X-Real-IP. Sans cette
// garantie, appliquer un quota partagé plutôt que faire confiance au client.
export function clientKey(headers: Headers, trustProxy: boolean) {
	const ip = headers.get('x-real-ip')?.trim() ?? '';
	return trustProxy && isIP(ip) ? ip : 'shared';
}

const windowMs = 15 * 60 * 1000;

export function createLimiter() {
	const key = randomBytes(32);
	const counters = new Map<string, { count: number; expires: number }>();
	return function retryAfter(path: string, address: string, now = Date.now()) {
		const limit = limits[path];
		if (!limit) return 0;
		const id = createHmac('sha256', key)
			.update(path + ':' + address)
			.digest('hex');
		for (const [entry, value] of counters) {
			if (value.expires > now) break;
			counters.delete(entry);
		}
		const counter = counters.get(id);
		if (!counter) {
			if (counters.size >= 10000) return 60;
			const value = { count: 1, expires: now + windowMs };
			counters.set(id, value);
			// Évacuer aussi les empreintes en l’absence de nouvelle requête.
			setTimeout(() => {
				if (counters.get(id) === value) counters.delete(id);
			}, windowMs).unref();
			return 0;
		}
		if (++counter.count <= limit) return 0;
		return Math.ceil((counter.expires - now) / 1000);
	};
}

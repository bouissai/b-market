type Endpoint =
	| '/api/auth/register'
	| '/api/auth/reset-password'
	| '/api/auth/verify-email'
	| '/api/users/me';

export async function accountRequest(path: Endpoint, values: object) {
	try {
		const response = await fetch(path, {
			method: path === '/api/users/me' ? 'PATCH' : 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(values),
		});
		if (response.status === 429) {
			return {
				ok: false,
				message: 'Trop de demandes. Réessayez dans quelques minutes.',
			};
		}
		const { message } = await response.json();
		if (typeof message !== 'string') throw new Error();
		return { ok: response.ok, message };
	} catch {
		return {
			ok: false,
			message: 'Service indisponible. Réessayez dans quelques instants.',
		};
	}
}

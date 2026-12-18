// Les liens reçus par e-mail ne peuvent reprendre qu’un parcours interne connu.
// La session et la propriété de la commande restent vérifiées sur la page cible.
export function loginTarget(path: string | null, isAdmin: boolean) {
	if (path === '/checkout' || path === '/order-history') return path;
	if (isAdmin && (path === '/admin' || path === '/admin/orders')) return path;
	const match = path?.match(
		/^\/(admin\/orders|order-history)\/([1-9]\d{0,9})$/,
	);
	if (
		match &&
		Number(match[2]) <= 2147483647 &&
		(isAdmin || match[1] === 'order-history')
	)
		return '/' + match[1] + '/' + match[2];
	return '/account-infos';
}
export function loginLink(path: string | null) {
	const safe = loginTarget(path, true);
	return safe === '/account-infos'
		? '/auth'
		: '/auth?retour=' + encodeURIComponent(safe);
}

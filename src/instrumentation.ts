// Ne rien démarrer pendant le build, sur Edge ou sans activation explicite.
// La connexion à la base reste différée jusqu’à la première passe.
export async function register() {
	if (
		process.env.NEXT_RUNTIME === 'nodejs' &&
		process.env.NODE_ENV === 'production' &&
		process.env.NEXT_PHASE !== 'phase-production-build' &&
		process.env.AUTH_CLEANUP_ENABLED === 'true'
	) {
		const { scheduleAuthCleanup } = await import('./lib/auth-cleanup');
		scheduleAuthCleanup(async () => (await import('./lib/prisma')).prisma);
	}
}

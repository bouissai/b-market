const dayMs = 24 * 60 * 60 * 1000;

type ExpiringTable = {
	deleteMany(args: {
		where: { expires: { lt: Date } };
		limit: number;
	}): Promise<{ count: number }>;
};

type ExpiringAuth = {
	session: ExpiringTable;
	verificationToken: ExpiringTable;
	adminEnrollment?: {
		deleteMany(args: {
			where: { expiresAt: { lt: Date } };
			limit: number;
		}): Promise<{ count: number }>;
	};
};

// Ne lire aucun jeton en mémoire. La condition d’expiration est appliquée
// lors de la suppression, avec un jour de marge pour les écarts d’horloge.
export async function cleanupExpiredAuth(db: ExpiringAuth) {
	const filter = {
		where: { expires: { lt: new Date(Date.now() - dayMs) } },
		limit: 500,
	};
	await db.session.deleteMany(filter);
	await db.verificationToken.deleteMany(filter);
	await db.adminEnrollment?.deleteMany({
		where: { expiresAt: { lt: new Date() } },
		limit: 500,
	});
}

export function scheduleAuthCleanup(connect: () => Promise<ExpiringAuth>) {
	async function run() {
		try {
			await cleanupExpiredAuth(await connect());
		} catch {
			console.error(
				'[auth] Nettoyage des sessions et liens expirés indisponible.',
			);
		} finally {
			// Attendre la fin de la passe précédente, même en cas d’erreur.
			setTimeout(run, dayMs).unref();
		}
	}
	setTimeout(run, 5 * 60 * 1000).unref();
}

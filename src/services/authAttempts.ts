import { prisma } from '@/lib/prisma';

const limits = { login: 15, grants: 8 } as const;

// Le proxy limite déjà les requêtes par adresse. Ce quota reste commun aux
// processus et aux adresses d’un même compte. Pas de ligne pour les inconnus.
// L’UPSERT réserve une place avant bcrypt, même en cas d’essais simultanés.
// À saturation, le refus ne repousse jamais la fin de la fenêtre.
export async function reserveAuthAttempt(
	userId: string,
	scope: keyof typeof limits,
) {
	const claimed = await prisma.$executeRaw`
		INSERT INTO "AuthAttempt" AS quota ("userId", "scope", "attempts", "expiresAt")
		VALUES (${userId}, ${scope}, 1, CURRENT_TIMESTAMP + INTERVAL '15 minutes')
		ON CONFLICT ("userId", "scope") DO UPDATE SET
			"attempts" = CASE WHEN quota."expiresAt" <= CURRENT_TIMESTAMP
				THEN 1 ELSE quota."attempts" + 1 END,
			"expiresAt" = CASE WHEN quota."expiresAt" <= CURRENT_TIMESTAMP
				THEN EXCLUDED."expiresAt" ELSE quota."expiresAt" END
		WHERE quota."expiresAt" <= CURRENT_TIMESTAMP OR quota."attempts" < ${limits[scope]}
	`;
	return claimed === 1;
}

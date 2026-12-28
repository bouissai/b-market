-- Nouvelles tables uniquement. Le code précédent peut continuer à fonctionner.
CREATE TABLE "AuthAttempt" (
    "userId" TEXT NOT NULL,
    "scope" TEXT NOT NULL CHECK ("scope" IN ('login', 'grants')),
    "attempts" INTEGER NOT NULL CHECK ("attempts" > 0),
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "AuthAttempt_pkey" PRIMARY KEY ("userId", "scope"),
    CONSTRAINT "AuthAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "AdminGrantEvent" (
    "id" SERIAL PRIMARY KEY,
    "actorId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "action" TEXT NOT NULL CHECK ("action" IN ('grant', 'revoke')),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "AdminGrantEvent_createdAt_idx" ON "AdminGrantEvent"("createdAt");

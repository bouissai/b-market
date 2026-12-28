-- Aucune modification des comptes, sessions ou commandes existants.
BEGIN;
SET LOCAL lock_timeout = '4s';
CREATE TABLE "AdminMfa" (
    "userId" TEXT PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "sealed" TEXT NOT NULL,
    "lastStep" INTEGER NOT NULL,
    "recoveryHashes" TEXT[] NOT NULL,
    "enabledAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "AdminEnrollment" (
    "userId" TEXT PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "tokenHash" TEXT NOT NULL,
    "sealed" TEXT NOT NULL,
    "recoveryHashes" TEXT[] NOT NULL,
    "replaces" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL
);
CREATE INDEX "AdminEnrollment_expiresAt_idx" ON "AdminEnrollment"("expiresAt");
COMMIT;

CREATE TABLE "AdminGrantKey" (
    "id" INTEGER PRIMARY KEY CHECK ("id" = 1),
    "hash" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1
);

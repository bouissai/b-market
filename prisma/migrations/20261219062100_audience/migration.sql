-- CreateTable
CREATE TABLE "AudienceCount" (
    "day" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "AudienceCount_pkey" PRIMARY KEY ("day","metric")
);

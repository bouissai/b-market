-- CreateEnum
CREATE TYPE "ReplacementStatus" AS ENUM ('PROPOSED', 'REPLACED', 'REMOVED', 'CANCELLED');

-- CreateTable
CREATE TABLE "OrderReplacement" (
    "id" TEXT NOT NULL,
    "orderId" INTEGER NOT NULL,
    "itemId" TEXT NOT NULL,
    "originalArticleId" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "originalUnit" TEXT NOT NULL,
    "originalQuantity" DOUBLE PRECISION NOT NULL,
    "originalPrice" DOUBLE PRECISION NOT NULL,
    "articleId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "message" TEXT NOT NULL,
    "totalBefore" DOUBLE PRECISION NOT NULL,
    "totalWith" DOUBLE PRECISION NOT NULL,
    "totalWithout" DOUBLE PRECISION NOT NULL,
    "status" "ReplacementStatus" NOT NULL DEFAULT 'PROPOSED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "answeredAt" TIMESTAMP(3),

    CONSTRAINT "OrderReplacement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrderReplacement_orderId_createdAt_idx" ON "OrderReplacement"("orderId", "createdAt");

-- AddForeignKey
ALTER TABLE "OrderReplacement" ADD CONSTRAINT "OrderReplacement_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Une seule proposition peut attendre une réponse, même en cas d'envois simultanés.
CREATE UNIQUE INDEX "OrderReplacement_pending_key" ON "OrderReplacement" ("orderId") WHERE "status" = 'PROPOSED';

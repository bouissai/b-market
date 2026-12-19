-- CreateTable
CREATE TABLE "RoastDay" (
    "day" TEXT NOT NULL,
    "total" INTEGER NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "perCustomer" INTEGER NOT NULL,
    "firstPickup" TEXT NOT NULL,
    "open" BOOLEAN NOT NULL DEFAULT true,
    "ready" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "RoastDay_pkey" PRIMARY KEY ("day")
);

-- CreateTable
CREATE TABLE "RoastBooking" (
    "id" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "userId" TEXT,
    "channel" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "pickup" TEXT NOT NULL,
    "qty" INTEGER NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoastBooking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoastAlert" (
    "bookingId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "attempt" TIMESTAMP(3),
    "sent" BOOLEAN NOT NULL DEFAULT false,
    "failed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "RoastAlert_pkey" PRIMARY KEY ("bookingId","kind")
);

-- CreateIndex
CREATE INDEX "RoastBooking_day_state_idx" ON "RoastBooking"("day", "state");

-- CreateIndex
CREATE INDEX "RoastBooking_userId_idx" ON "RoastBooking"("userId");

-- AddForeignKey
ALTER TABLE "RoastBooking" ADD CONSTRAINT "RoastBooking_day_fkey" FOREIGN KEY ("day") REFERENCES "RoastDay"("day") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoastBooking" ADD CONSTRAINT "RoastBooking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoastAlert" ADD CONSTRAINT "RoastAlert_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "RoastBooking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RoastDay" ADD CONSTRAINT "roast_day_range" CHECK ("total" BETWEEN 0 AND 999 AND "priceCents" BETWEEN 1 AND 99999 AND "perCustomer" BETWEEN 1 AND 99);
ALTER TABLE "RoastBooking" ADD CONSTRAINT "roast_amount_range" CHECK ("qty" BETWEEN 1 AND 999 AND "state" IN ('BOOKED','PICKED','CANCELLED') AND "channel" IN ('WEB','SHOP','PHONE','DIRECT'));

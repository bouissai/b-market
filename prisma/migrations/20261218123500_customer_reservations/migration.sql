BEGIN;
ALTER TABLE "User" ADD COLUMN "canReserve" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "OrderItem" ADD COLUMN "unavailable" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "OrderNotification" ADD COLUMN "superseded" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Order"
    ADD COLUMN "online" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "promoDiscountAtOrder" DOUBLE PRECISION;

-- Seules les demandes web ont reçu un accusé de réception ou une alerte boutique.
UPDATE "Order" AS o SET "online" = true
WHERE EXISTS (
    SELECT 1 FROM "OrderNotification" AS n
    WHERE n."orderId" = o.id AND n.kind IN ('NEW', 'RECEIVED')
);
UPDATE "Order" AS o SET "promoDiscountAtOrder" = p.discount
FROM "PromoCode" AS p WHERE p.id = o."promoCodeId";
COMMIT;

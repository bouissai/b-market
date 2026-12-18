-- Les pas de 0,25 sont représentables exactement en double précision.
-- Les quantités entières déjà enregistrées gardent leur valeur et leur unité.
BEGIN;
SET LOCAL lock_timeout = '4s';

ALTER TABLE "CartItem" ALTER COLUMN "quantity" SET DEFAULT 1,
    ALTER COLUMN "quantity" SET DATA TYPE DOUBLE PRECISION,
    ADD CONSTRAINT "CartItem_quantity_quarters"
    CHECK ("quantity" BETWEEN 0.25 AND 99 AND "quantity" * 4 = trunc("quantity" * 4));

ALTER TABLE "OrderItem" ALTER COLUMN "quantity" SET DEFAULT 1,
    ALTER COLUMN "quantity" SET DATA TYPE DOUBLE PRECISION,
    ADD CONSTRAINT "OrderItem_quantity_quarters"
    CHECK ("quantity" BETWEEN 0.25 AND 99 AND "quantity" * 4 = trunc("quantity" * 4));
COMMIT;

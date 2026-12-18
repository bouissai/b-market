-- Les anciens exports restent valides. Une recette peut exprimer un nombre de pièces
-- et proposer un poids de réservation distinct quand le magasin vend au kilo.
BEGIN;
SET LOCAL lock_timeout = '4s';
ALTER TABLE "Recipe" ADD COLUMN "cuisine" TEXT;
ALTER TABLE "RecipeStep" ADD COLUMN "heading" TEXT;
ALTER TABLE "RecipeIngredient" ALTER COLUMN "cartQuantity" TYPE DOUBLE PRECISION,
    ADD CONSTRAINT "RecipeIngredient_quantity_quarters"
    CHECK ("cartQuantity" BETWEEN 0.25 AND 99 AND "cartQuantity" * 4 = trunc("cartQuantity" * 4));
COMMIT;

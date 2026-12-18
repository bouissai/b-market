-- Les valeurs historiques n'indiquent pas si elles se rapportent au plat ou à une portion.
ALTER TABLE "Recipe" ADD COLUMN "nutritionPerServing" BOOLEAN NOT NULL DEFAULT false;

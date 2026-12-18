-- Conserver le sens des quantités, même si le catalogue évolue.
BEGIN;
SET LOCAL lock_timeout = '4s';
ALTER TABLE "CartItem" ADD COLUMN "unitAtAdd" TEXT;
ALTER TABLE "OrderItem" ADD COLUMN "unitAtOrder" TEXT, ADD COLUMN "nameAtOrder" TEXT;
UPDATE "CartItem" AS i SET "unitAtAdd" = a.unit FROM "Article" AS a WHERE a.id = i."articleId";
UPDATE "OrderItem" AS i SET "unitAtOrder" = a.unit, "nameAtOrder" = a.name FROM "Article" AS a WHERE a.id = i."articleId";
COMMIT;

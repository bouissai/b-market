-- Tarifs TTC confirmés à la pièce le 01/01/2027. La rôtisserie reste indépendante.
BEGIN;
SET LOCAL lock_timeout = '4s';

CREATE TEMP TABLE volailles_piece ON COMMIT DROP AS
SELECT a.id, a.name, a.unit, v.description
FROM "Article" a
JOIN (VALUES
    ('art6', 'Poulet entier', 'Poulet cru vendu à la pièce. Précisez au retrait si vous souhaitez le faire découper.'),
    ('bouissa-poulet-fermier', 'Poulet fermier Label Rouge', 'Poulet fermier entier vendu à la pièce. Précisez si vous souhaitez le faire découper.'),
    ('bouissa-pintade-fermiere', 'Pintade fermière Label Rouge', 'Pintade fermière entière vendue à la pièce, à cuire en cocotte ou à rôtir au four.')
) AS v(id, nom, description) ON a.id = v.id AND a.name = v.nom
WHERE a.unit = 'kg';

-- Les offres déjà envoyées doivent garder l’unité présentée au client.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM "OrderReplacement" r JOIN volailles_piece v ON v.id = r."articleId" WHERE r.status = 'PROPOSED') THEN
        RAISE EXCEPTION 'Une proposition au kilo attend encore la réponse du client.';
    END IF;
    IF EXISTS (SELECT 1 FROM "RecipeIngredient" i JOIN volailles_piece v ON v.id = i."articleId") THEN
        RAISE EXCEPTION 'Vérifier le nombre de volailles des recettes déjà liées avant de changer leur unité.';
    END IF;
END $$;

-- Ne jamais transformer un ancien poids en un nombre d’animaux, même pour 2 kg.
UPDATE "CartItem" i SET "unitAtAdd" = v.unit
FROM volailles_piece v WHERE i."articleId" = v.id AND i."unitAtAdd" IS NULL;
UPDATE "OrderItem" i SET "unitAtOrder" = v.unit
FROM volailles_piece v WHERE i."articleId" = v.id AND i."unitAtOrder" IS NULL;

UPDATE "Article" a SET unit = 'pièce', description = v.description, "updatedAt" = now()
FROM volailles_piece v WHERE v.id = a.id;

-- « 1 poulet de 1,5 kg » décrit le calibre de la recette et correspond à une pièce.
UPDATE "RecipeIngredient" i SET "articleId" = 'art6', "cartQuantity" = 1
WHERE i."articleId" IS NULL AND i."cartQuantity" IS NULL
  AND (i.name, i."displayQuantity") IN (('Poulet entier halal', '1 poulet de 1,5 kg'), ('Poulet entier', '1 pièce'))
  AND EXISTS (SELECT 1 FROM volailles_piece WHERE id = 'art6');
COMMIT;

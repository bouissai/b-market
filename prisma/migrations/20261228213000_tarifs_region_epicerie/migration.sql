-- Tarifs TTC communiqués par la boutique le 28/12/2026.
-- La rôtisserie conserve son stock à la pièce et ses réservations séparées.
BEGIN;
SET LOCAL lock_timeout = '4s';

UPDATE "Category" SET description = 'Volailles de la région, découpes de poulet et de dinde et volailles fermières Label Rouge.', "updatedAt" = now()
WHERE name = 'Volaille' AND description = 'Ailes, pilons et escalopes de poulet vendus au poids.';
UPDATE "Category" SET description = 'Épices, semoule, couscous, tortillas et charbon de bois.', "updatedAt" = now()
WHERE name = 'Épices' AND description IN ('Épices, assaisonnements et semoule fine.', 'Un assortiment d''épices authentiques pour relever vos viandes et plats maison.');

-- Réactiver les fiches connues en conservant leurs identifiants. En cas de
-- changement d’unité, garder l’unité du panier pour imposer une nouvelle sélection.
UPDATE "CartItem" i SET "unitAtAdd" = a.unit
FROM "Article" a
WHERE a.id = i."articleId" AND a.name = 'Poulet entier'
  AND a.unit = 'pièce' AND i."unitAtAdd" IS NULL;

WITH grille(id, nom, unite, prix, photo, description, rayon) AS (VALUES
    ('art7', 'Escalopes de poulet', 'kg', 10.99, '/images/escalopes-poulet.webp', 'À poêler entières ou à détailler en lamelles pour un chawarma. Indiquez le nombre d’escalopes ou la découpe souhaitée.', 'Volaille'),
    ('cmxu1jjda000hqc19hwxeocpm', 'Escalope de dinde', 'kg', 11.99, '/images/no-img.png', 'Une tranche fine de filet de dinde à poêler ou à paner. Précisez le nombre de tranches souhaité.', 'Volaille'),
    ('cmkxwnowv000oqx01zafjfevc', 'Pilon de poulet', 'kg', 6.99, '/images/pilon-poulet.webp', 'Des pilons frais à rôtir avec des pommes de terre ou à faire mijoter dans une sauce aux poivrons et à la tomate.', 'Volaille'),
    ('cmkvnbfcq0000qx018gcni9y0', 'Aile de poulet', 'kg', 5.99, '/images/aile-poulet.webp', 'Pour des ailes rôties au four ou grillées, préparez une marinade au citron, à l’ail et au paprika.', 'Volaille'),
    ('cmxu1jjda000fqc19q3w9thuw', 'Cuisse de poulet', 'kg', 5.99, '/images/cuisse-poulet-crue.webp', 'Une cuisse entière avec le haut de cuisse et le pilon, à rôtir au four ou à mijoter en cocotte.', 'Volaille'),
    ('bouissa-foie-volaille', 'Foie de volaille', 'kg', 8.99, '/images/foie-volaille.webp', 'À poêler avec des oignons et du persil ou à utiliser dans une farce.', 'Volaille'),
    ('art6', 'Poulet entier', 'kg', 5.99, '/images/poulet-entier.webp', 'Poulet cru vendu au kilo. Indiquez le nombre de poulets et le poids total souhaités.', 'Volaille'),
    ('bouissa-cuisse-dinde', 'Cuisse de dinde', 'kg', 8.99, '/images/no-img.png', 'À rôtir entière sur un lit de légumes ou à faire découper pour un plat mijoté.', 'Volaille'),
    ('bouissa-pintade-fermiere', 'Pintade fermière Label Rouge', 'kg', 12.99, '/images/no-img.png', 'Pintade fermière entière à cuire en cocotte avec des champignons ou à rôtir au four.', 'Volaille'),
    ('bouissa-poulet-fermier', 'Poulet fermier Label Rouge', 'kg', 8.99, '/images/no-img.png', 'Poulet fermier entier vendu au poids. Précisez si vous souhaitez le faire découper.', 'Volaille'),
    ('bouissa-cuisse-poulet-fermier', 'Cuisse de poulet fermier Label Rouge', 'kg', 11.99, '/images/no-img.png', 'Cuisse de poulet fermier à faire dorer au four avec des pommes de terre et du thym.', 'Volaille'),
    ('bouissa-girofle', 'Clous de girofle', '100g', 2.99, '/images/girofle.webp', 'Des clous entiers à piquer dans un oignon pour parfumer un bouillon ou un pot-au-feu.', 'Épices'),
    ('cmkwwdkld000gqx0125w4qmek', 'Cannelle moulue 100 g', '100g', 2.99, '/images/cannelle.webp', 'Cannelle en poudre pour les tajines et les plats sucrés-salés. Une pincée suffit pour parfumer une sauce.', 'Épices'),
    ('bouissa-nigelle', 'Graines de nigelle', '100g', 3.50, '/images/nigelle.webp', 'Graines noires à parsemer sur les pains et les galettes avant la cuisson.', 'Épices'),
    ('cmkwwr48f000kqx01b36oxnak', 'Épices tex-mex', '100g', 2.20, '/images/tex-mex.webp', 'Pour les fajitas et les grillades. Ce mélange réunit oignon, piment, tomate, coriandre, thym, gingembre, muscade, cumin, girofle, carvi et origan.', 'Épices'),
    ('bouissa-couscous-5kg', 'Couscous 5 kg', '5 kg', 14.99, '/images/couscous.webp', 'Graines de couscous en sac de 5 kg, à accompagner de légumes et de viande.', 'Épices'),
    ('bouissa-semoule-5kg', 'Semoule 5 kg', '5 kg', 7.99, '/images/semoule-seche.webp', 'Semoule en sac de 5 kg pour les pains, les galettes et les pâtisseries.', 'Épices'),
    ('bouissa-tortillas-30', 'Tortillas 30 cm', 'paquet', 4.50, '/images/no-img.png', 'Paquet de feuilles de tortillas de 30 cm de diamètre pour les grands wraps.', 'Épices'),
    ('bouissa-tortillas-25', 'Tortillas 25 cm', 'paquet', 3.50, '/images/no-img.png', 'Paquet de feuilles de tortillas de 25 cm de diamètre pour les fajitas et les wraps.', 'Épices'),
    ('bouissa-charbon', 'Charbon de bois', 'sac', 6.99, '/images/charbon.webp', 'Charbon de bois pour les grillades au barbecue en extérieur. Vendu au sac.', 'Épices'),
    ('bouissa-foie-veau', 'Foie de veau', 'kg', 22.99, '/images/foie-veau.webp', 'À demander en tranches fines ou épaisses pour une cuisson à la poêle.', 'Veau'),
    ('bouissa-saucisse-veau', 'Saucisse de veau', 'kg', 17.99, '/images/no-img.png', 'Saucisses de veau à griller ou à poêler. Précisez le nombre souhaité au moment de la réservation.', 'Veau'),
    ('bouissa-paupiette-veau', 'Paupiette de veau', 'kg', 19.99, '/images/no-img.png', 'Une escalope de veau roulée autour d’une farce, à faire mijoter en cocotte.', 'Veau'),
    ('cmkxx6jtv000qqx01bszocvf0', 'Foie de bœuf', 'kg', 7.00, '/images/foie-boeuf.webp', 'À demander en tranches à poêler ou en morceaux pour des brochettes.', 'Boeuf'),
    ('bouissa-merguez-boeuf', 'Merguez de bœuf', 'kg', 14.99, '/images/no-img.png', 'Des merguez à griller ou à servir avec un couscous. Indiquez le nombre de pièces souhaité.', 'Boeuf'),
    ('bouissa-foie-agneau', 'Foie d’agneau', 'kg', 14.99, '/images/foie-agneau.webp', 'À faire découper en dés pour des brochettes ou en tranches à poêler.', 'Agneau'),
    ('bouissa-coeur-agneau', 'Cœur d’agneau', 'kg', 14.99, '/images/coeur-agneau.webp', 'Cœur d’agneau à demander entier ou découpé en morceaux pour des brochettes.', 'Agneau')
)
INSERT INTO "Article" AS a (id, name, unit, price, image, description, "updatedAt", "categoryId")
SELECT g.id, g.nom, g.unite, g.prix, g.photo, g.description, now(), c.id
FROM grille g JOIN "Category" c ON c.name = g.rayon
ON CONFLICT (name) DO UPDATE SET
    unit = EXCLUDED.unit,
    price = EXCLUDED.price,
    description = CASE WHEN a."archivedAt" IS NOT NULL THEN EXCLUDED.description ELSE a.description END,
    image = CASE WHEN a.image IN ('/images/no-img.png', '/images/escalope-dinde.webp', '/images/cuisse-poulet.webp')
                 THEN EXCLUDED.image ELSE a.image END,
    "archivedAt" = NULL, "updatedAt" = now()
WHERE a."categoryId" = EXCLUDED."categoryId"
  AND (a.unit = EXCLUDED.unit OR (a.name = 'Poulet entier' AND a.unit = 'pièce'))
  AND (a."archivedAt" IS NOT NULL OR a.price <> EXCLUDED.price OR a.unit <> EXCLUDED.unit
       OR (a.image IN ('/images/no-img.png', '/images/escalope-dinde.webp', '/images/cuisse-poulet.webp')
           AND a.image <> EXCLUDED.image));

COMMIT;

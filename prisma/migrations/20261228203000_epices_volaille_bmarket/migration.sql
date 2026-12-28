-- Prix TTC indicatifs relevés le 28/12/2026 sur les pages publiques de bmarket.fr.
-- Conserver les liens publics des articles supprimés et les ID des fiches archivées.
BEGIN;
SET LOCAL lock_timeout = '4s';

INSERT INTO "Category" (id, name, image, featured, description, "updatedAt") VALUES
    ('rayon-epices', 'Épices', '/images/rayon-epices.webp', true, 'Épices, assaisonnements et semoule fine.', now()),
    ('rayon-volaille', 'Volaille', '/images/rayon-volaille.webp', true, 'Ailes, pilons et escalopes de poulet vendus au poids.', now())
ON CONFLICT (name) DO NOTHING;

UPDATE "Category" SET description = 'Ailes, pilons et escalopes de poulet vendus au poids.', "updatedAt" = now()
WHERE name = 'Volaille' AND description = 'Poulet fermier, dinde, pintade et canard pour des recettes traditionnelles ou festives.';

WITH catalogue(id, nom, unite, prix, photo, description, rayon) AS (VALUES
    ('cmkwwh9c8000hqx01xm0a8rna', 'Ail en poudre', '100g', 2.50, '/images/ail-poudre.webp', 'De l’ail déshydraté finement moulu pour les marinades, les sauces et les boulettes de viande.', 'Épices'),
    ('cmkwwixf5000iqx011njefrc1', 'Ail semoule', '100g', 2.50, '/images/ail-semoule.webp', 'L’ail en semoule garde un grain plus marqué que la poudre. À essayer dans une marinade pour brochettes de bœuf.', 'Épices'),
    ('cmkwwnd8z000jqx01q583pni9', 'Assaisonnement kefta', '100g', 4.50, '/images/kefta.webp', 'Pour les boulettes et les brochettes de kefta. Mélangez les épices à la viande hachée avant de la façonner.', 'Épices'),
    ('cmkwwdkld000gqx0125w4qmek', 'Cannelle moulue 100 g', '100g', 2.50, '/images/cannelle.webp', 'Cannelle en poudre pour les tajines et les plats sucrés-salés. Une pincée suffit pour parfumer une sauce.', 'Épices'),
    ('art9', 'Cumin moulu', '100g', 2.50, '/images/cumin.webp', 'Le cumin moulu parfume la kefta, les brochettes de bœuf et la semoule. Ajoutez-le à la viande avant de former les boulettes.', 'Épices'),
    ('cmkwwv0b6000mqx01eof6e2q3', 'Épices pour poulet', '100g', 4.90, '/images/epices-poulet.webp', 'Un assaisonnement pour le poulet rôti, les pilons et les ailes. À mélanger avec un peu d’huile pour enrober les morceaux.', 'Épices'),
    ('cmkwwr48f000kqx01b36oxnak', 'Épices tex-mex', '100g', 4.50, '/images/tex-mex.webp', 'Pour les fajitas et les grillades. Ce mélange réunit oignon, piment, tomate, coriandre, thym, gingembre, muscade, cumin, girofle, carvi et origan.', 'Épices'),
    ('art8', 'Mélange Ras el hanout', '100g', 3.50, '/images/ras-el-hanout.webp', 'Ce mélange d’épices parfume le bouillon d’un couscous, un tajine d’agneau ou une marinade pour poulet.', 'Épices'),
    ('cmkwwt73d000lqx01yd1q6f14', 'Piment doux', '100g', 4.90, '/images/piment-doux.webp', 'Aussi appelé paprika, le piment doux apporte une couleur rouge aux marinades, aux sauces et aux grillades.', 'Épices'),
    ('art10', 'Semoule fine', 'kg', 3.90, '/images/semoule.webp', 'Semoule fine pour accompagner une kefta en sauce ou des légumes mijotés. Le poids réservé correspond à la semoule sèche.', 'Épices'),
    ('cmkvnbfcq0000qx018gcni9y0', 'Aile de poulet', 'kg', 4.90, '/images/aile-poulet.webp', 'Pour des ailes rôties au four ou grillées, préparez une marinade au citron, à l’ail et au paprika.', 'Volaille'),
    ('art7', 'Escalopes de poulet', 'kg', 10.99, '/images/escalopes-poulet.webp', 'À poêler entières ou à détailler en lamelles pour un chawarma. Indiquez le nombre d’escalopes ou la découpe souhaitée.', 'Volaille'),
    ('cmkxwnowv000oqx01zafjfevc', 'Pilon de poulet', 'kg', 3.90, '/images/pilon-poulet.webp', 'Des pilons frais à rôtir avec des pommes de terre ou à faire mijoter dans une sauce aux poivrons et à la tomate.', 'Volaille')
)
INSERT INTO "Article" AS a (id, name, unit, price, image, description, "updatedAt", "categoryId")
SELECT t.id, t.nom, t.unite, t.prix, t.photo, t.description, now(), c.id
FROM catalogue t JOIN "Category" c ON c.name = t.rayon
ON CONFLICT (name) DO UPDATE
SET price = EXCLUDED.price,
    image = CASE WHEN a.image = '/images/no-img.png' THEN EXCLUDED.image ELSE a.image END,
    "archivedAt" = NULL, "updatedAt" = now()
WHERE a."categoryId" = EXCLUDED."categoryId" AND a.unit = EXCLUDED.unit
  AND (a."archivedAt" IS NOT NULL OR a.price <> EXCLUDED.price
       OR a.image = '/images/no-img.png');

-- Les liens des ingrédients en vente ont été conservés à l’étape d’archivage.
COMMIT;

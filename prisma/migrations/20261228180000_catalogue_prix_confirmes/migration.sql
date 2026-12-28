-- Retirer du catalogue les références hors grille au 28 décembre 2026.
-- L'historique des ventes conserve les identifiants, montants et libellés.
BEGIN;
SET LOCAL lock_timeout = '4s';
ALTER TABLE "Article" ADD COLUMN "archivedAt" TIMESTAMP(3);

-- Seuls les retraits définitifs sortent de la vente. Conserver sans interruption
-- les identifiants, les paniers et les liens de recettes pour les 13 références
-- d’épices et de volaille dont les prix sont repris de bmarket.fr.
CREATE TEMP TABLE retraits ON COMMIT DROP AS
SELECT a.id FROM "Article" a
WHERE NOT EXISTS (
    SELECT 1 FROM (VALUES
        ('Tende de tranche', 24.99),
        ('Filet de bœuf', 34.99),
        ('Faux-filet de bœuf', 29.99),
        ('Rumsteck de bœuf', 25.99),
        ('Entrecôte de bœuf', 25.99),
        ('Noix d’entrecôte', 25.99),
        ('Aloyau à l’os', 28.99),
        ('Côte de bœuf avec os', 29.99),
        ('Tranche de bœuf', 29.99),
        ('Aiguillette baronne', 19.99),
        ('Bavette d’aloyau', 19.99),
        ('Araignée de bœuf', 19.99),
        ('Onglet de bœuf', 22.99),
        ('Dessous de palette de bœuf', 24.99),
        ('Hampe de bœuf', 19.99),
        ('Pièce parée de bœuf', 24.99),
        ('Bavette de flanchet', 19.99),
        ('Basse côte de bœuf', 18.99),
        ('Macreuse', 18.99),
        ('Jumeau de bœuf', 18.99),
        ('Rond de gîte', 22.99),
        ('Gîte de bœuf', 19.99),
        ('Gîte à la noix', 18.99),
        ('Paleron de bœuf', 19.99),
        ('Collier de bœuf', 15.99),
        ('Jarret de bœuf', 15.99),
        ('Poitrine de bœuf', 11.99),
        ('Plat de côtes de bœuf', 11.99),
        ('Queue de bœuf', 12.99),
        ('Bifteck haché', 18.99),
        ('Filet de veau', 35.99),
        ('Noix de veau', 29.99),
        ('Quasi de veau', 29.99),
        ('Côte filet de veau', 22.99),
        ('Côte de veau', 22.99),
        ('Collier de veau', 15.99),
        ('Côte découverte de veau', 18.99),
        ('Épaule de veau avec os', 16.99),
        ('Jarret de veau avec os', 16.99),
        ('Poitrine de veau', 17.99),
        ('Gigot d’agneau', 19.99),
        ('Gigot raccourci d’agneau', 22.99),
        ('Côtes filet d’agneau', 19.99),
        ('Côte d’agneau', 19.99),
        ('Côte découverte d’agneau', 19.99),
        ('Carré d’agneau', 19.99),
        ('Épaule d’agneau', 17.99),
        ('Épaule d’agneau semi-désossée', 19.99),
        ('Collier d’agneau', 17.99),
        ('Poitrine d’agneau', 16.99),
        ('Selle d’agneau', 19.99)
    ) AS grille(nom, prix)
    WHERE a.name = grille.nom AND a.price = grille.prix::double precision
      AND lower(trim(a.unit)) = 'kg'
)
AND NOT EXISTS (
    SELECT 1 FROM "Category" c WHERE c.id = a."categoryId" AND (
        (c.name = 'Volaille' AND a.unit = 'kg'
            AND a.name IN ('Aile de poulet', 'Pilon de poulet', 'Escalopes de poulet'))
        OR (c.name = 'Épices' AND (
            (a.name = 'Semoule fine' AND a.unit = 'kg')
            OR (a.unit = '100g' AND a.name IN (
                'Ail en poudre', 'Ail semoule', 'Assaisonnement kefta',
                'Cannelle moulue 100 g', 'Cumin moulu', 'Épices pour poulet',
                'Épices tex-mex', 'Mélange Ras el hanout', 'Piment doux'
            ))
        ))
    )
);

-- Conserver le texte des recettes sans proposer ces ingrédients à la vente.
UPDATE "RecipeIngredient" SET "articleId" = NULL, "cartQuantity" = NULL
WHERE "articleId" IN (SELECT id FROM retraits);

-- Le catalogue et le panier filtrent les articles archivés. Conserver les lignes
-- historiques pour permettre une remise en vente sans perte de données.
UPDATE "Article" SET "archivedAt" = now(), "updatedAt" = now()
WHERE id IN (SELECT id FROM retraits);

-- Remplacer uniquement les photos par défaut, sans écraser un envoi du magasin.
UPDATE "Article" AS a
SET image = p.photo, "updatedAt" = now()
FROM (VALUES
    ('Dessous de palette de bœuf', '/images/rayon-boeuf.webp', '/images/dessous-palette.webp'),
    ('Pièce parée de bœuf', '/images/rayon-boeuf.webp', '/images/piece-paree.webp'),
    ('Quasi de veau', '/images/rayon-veau.webp', '/images/quasi-veau.webp'),
    ('Collier de veau', '/images/rayon-veau.webp', '/images/collier-veau.webp'),
    ('Poitrine de veau', '/images/rayon-veau.webp', '/images/poitrine-veau.webp'),
    ('Filet de veau', '/images/filet-veau.webp', '/images/filet-veau-decoupe.webp'),
    ('Rond de gîte', '/images/rond-gite.webp', '/images/rond-gite-decoupe.webp'),
    ('Selle d’agneau', '/images/selle-agneau.webp', '/images/selle-agneau-decoupe.webp')
) AS p(nom, ancienne, photo)
WHERE a.name = p.nom AND a."archivedAt" IS NULL
  AND a.image IN (p.ancienne, '/images/no-img.png');

COMMIT;

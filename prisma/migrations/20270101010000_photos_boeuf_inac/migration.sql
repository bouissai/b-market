-- Compléter seulement les fiches sans photo. Conserver les choix de la boutique.
UPDATE "Article" AS a
SET image = p.photo, "updatedAt" = CURRENT_TIMESTAMP
FROM (VALUES
    ('Gîte à la noix', '/images/gite-noix-inac.webp'),
    ('Rumsteck de bœuf', '/images/rumsteck-inac.webp'),
    ('Rond de gîte', '/images/rond-gite-inac.webp'),
    ('Araignée de bœuf', '/images/araignee-boeuf-inac.webp'),
    ('Collier de bœuf', '/images/collier-boeuf-inac.webp'),
    ('Macreuse', '/images/macreuse-inac.webp'),
    ('Jumeau de bœuf', '/images/jumeau-boeuf-inac.webp')
) AS p(nom, photo)
WHERE a.name = p.nom AND a.image = '/images/no-img.png' AND a."archivedAt" IS NULL;

-- Retirer seulement les clichés examinés. Les photos personnalisées restent en place.
UPDATE "Article" AS a
SET image = '/images/no-img.png', "updatedAt" = CURRENT_TIMESTAMP
FROM (VALUES
    ('Araignée de bœuf', '/images/araignee-boeuf.webp'),
    ('Collier de bœuf', '/images/collier-boeuf.webp'),
    ('Gîte à la noix', '/images/gite-noix.webp'),
    ('Jumeau de bœuf', '/images/jumeau-boeuf.webp'),
    ('Macreuse', '/images/macreuse.webp'),
    ('Noix d’entrecôte', '/images/noix-entrecote.webp'),
    ('Rond de gîte', '/images/rond-gite-decoupe.webp'),
    ('Rumsteck de bœuf', '/images/rumsteck.webp'),
    ('Collier de veau', '/images/collier-veau-seul.webp'),
    ('Côte découverte de veau', '/images/cote-decouverte-veau.webp'),
    ('Noix de veau', '/images/noix-veau.webp'),
    ('Poitrine de veau', '/images/poitrine-veau.webp'),
    ('Épaule de veau avec os', '/images/epaule-veau.webp'),
    ('Côte découverte d’agneau', '/images/cote-decouverte-agneau.webp'),
    ('Gigot raccourci d’agneau', '/images/gigot-raccourci.webp'),
    ('Selle d’agneau', '/images/selle-agneau-decoupe.webp'),
    ('Épaule d’agneau semi-désossée', '/images/epaule-semi-desossee.webp')
) AS p(nom, photo)
WHERE a.name = p.nom AND a.image = p.photo AND a."archivedAt" IS NULL;

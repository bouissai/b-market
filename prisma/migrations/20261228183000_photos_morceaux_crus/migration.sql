-- Conserver les photos personnalisées, les prix et les références en commande.
UPDATE "Article" AS a
SET image = p.photo, "updatedAt" = CURRENT_TIMESTAMP
FROM (VALUES
    ('Dessous de palette de bœuf', '/images/dessous-palette.webp', '/images/dessous-palette-cru.webp'),
    ('Quasi de veau', '/images/quasi-veau.webp', '/images/quasi-veau-cru.webp'),
    ('Collier de veau', '/images/collier-veau.webp', '/images/collier-veau-decoupe.webp')
) AS p(nom, ancienne, photo)
WHERE a.name = p.nom AND a.image = p.ancienne AND a."archivedAt" IS NULL;

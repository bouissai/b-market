-- Conserver les photos personnalisées, les prix et les références en commande.
UPDATE "Article" AS a
SET image = p.photo, "updatedAt" = CURRENT_TIMESTAMP
FROM (VALUES
    ('Quasi de veau', '/images/quasi-veau-cru.webp', '/images/quasi-veau-medaillon.webp'),
    ('Collier de veau', '/images/collier-veau-decoupe.webp', '/images/collier-veau-seul.webp')
) AS p(nom, ancienne, photo)
WHERE a.name = p.nom AND a.image = p.ancienne AND a."archivedAt" IS NULL;

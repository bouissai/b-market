-- Ne remplacer que la photo sous film du quasi de veau.
UPDATE "Article"
SET image = '/images/quasi-veau-nature.webp', "updatedAt" = CURRENT_TIMESTAMP
WHERE name = 'Quasi de veau'
  AND image = '/images/quasi-veau-medaillon.webp'
  AND "archivedAt" IS NULL;

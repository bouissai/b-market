-- Laisser le catalogue afficher la photo du rayon, sans écraser un cliché ajouté en boutique.
UPDATE "Article"
SET image = '/images/no-img.png', "updatedAt" = CURRENT_TIMESTAMP
WHERE name = 'Quasi de veau'
  AND image = '/images/quasi-veau-nature.webp'
  AND "archivedAt" IS NULL;

-- Garder la fiche, son prix et ses liens avec les paniers et les commandes.
UPDATE "Article" AS a
SET name = 'Épaule de veau pour blanquette',
    description = 'Demandez des cubes d’épaule de 3 à 4 cm pour une cuisson douce et régulière en cocotte.',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE a.name = 'Veau pour blanquette' AND a.unit = 'kg'
  AND (COALESCE(BTRIM(a.description), '') = ''
       OR a.description = 'Pour une blanquette ou un sauté de veau. Précisez la taille des morceaux à la réservation.')
  AND NOT EXISTS (
    SELECT 1 FROM "Article" WHERE name = 'Épaule de veau pour blanquette'
  );

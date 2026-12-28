-- Tarifs TTC/kg communiqués par la boucherie le 28/12/2026.
-- Ne jamais recréer une fiche existante : ses références servent aux paniers,
-- aux recettes et aux réservations. Les montants des commandes sont conservés.
BEGIN;
SET LOCAL lock_timeout = '4s';

CREATE TEMP TABLE tarifs_bouissa (
    code text PRIMARY KEY, rayon text, nom text UNIQUE, prix numeric(8,2),
    ancien_nom text, photo text, description text
) ON COMMIT DROP;

INSERT INTO tarifs_bouissa VALUES
    ('tende-tranche', 'Boeuf', 'Tende de tranche', 24.99, NULL, '/images/tende-tranche.webp', 'À demander en steaks fins pour la poêle ou en une seule pièce pour un rôti.'),
    ('filet-boeuf', 'Boeuf', 'Filet de bœuf', 34.99, NULL, '/images/filet-boeuf.webp', 'À demander en médaillons pour la poêle ou en un seul morceau pour un rôti.'),
    ('faux-filet', 'Boeuf', 'Faux-filet de bœuf', 29.99, NULL, '/images/faux-filet.webp', 'Pour une cuisson à la poêle ou au gril. Indiquez l’épaisseur souhaitée pour vos tranches.'),
    ('rumsteck', 'Boeuf', 'Rumsteck de bœuf', 25.99, NULL, '/images/rumsteck.webp', 'À griller en steak ou à saisir en fines lamelles pour un wok.'),
    ('entrecote', 'Boeuf', 'Entrecôte de bœuf', 25.99, 'Entrecôte de boeuf', '/images/entrecote.webp', 'Une entrecôte de bœuf maturée à saisir à la poêle ou au gril. Précisez si vous préférez une pièce à partager ou plusieurs tranches.'),
    ('noix-entrecote', 'Boeuf', 'Noix d’entrecôte', 25.99, NULL, '/images/noix-entrecote.webp', 'Le cœur de l’entrecôte, à saisir à la poêle ou au gril.'),
    ('aloyau-os', 'Boeuf', 'Aloyau à l’os', 28.99, NULL, '/images/aloyau-os.webp', 'Pour une grillade à partager, précisez l’épaisseur souhaitée.'),
    ('cote-boeuf', 'Boeuf', 'Côte de bœuf avec os', 29.99, NULL, '/images/cote-boeuf.webp', 'Une pièce à partager au gril. Précisez le nombre de convives pour guider la découpe.'),
    ('tranche-boeuf', 'Boeuf', 'Tranche de bœuf', 29.99, NULL, '/images/tranche-boeuf.webp', 'Indiquez le nombre de tranches et leur épaisseur à la réservation.'),
    ('aiguillette-baronne', 'Boeuf', 'Aiguillette baronne', 19.99, NULL, '/images/aiguillette-baronne.webp', 'À faire rôtir entière ou à griller en tranches.'),
    ('bavette-aloyau', 'Boeuf', 'Bavette d’aloyau', 19.99, NULL, '/images/bavette-aloyau.webp', 'À saisir à la poêle et à servir avec des échalotes.'),
    ('araignee-boeuf', 'Boeuf', 'Araignée de bœuf', 19.99, NULL, '/images/araignee-boeuf.webp', 'Une petite pièce de bœuf à saisir rapidement au gril.'),
    ('onglet-boeuf', 'Boeuf', 'Onglet de bœuf', 22.99, NULL, '/images/onglet-boeuf.webp', 'À poêler puis à trancher dans le sens contraire des fibres.'),
    ('dessous-palette', 'Boeuf', 'Dessous de palette de bœuf', 24.99, NULL, '/images/rayon-boeuf.webp', 'Pour une cuisson en cocotte, demandez une pièce entière ou des morceaux réguliers.'),
    ('hampe-boeuf', 'Boeuf', 'Hampe de bœuf', 19.99, NULL, '/images/hampe-boeuf.webp', 'À griller puis à couper en fines tranches à travers les fibres.'),
    ('piece-paree', 'Boeuf', 'Pièce parée de bœuf', 24.99, NULL, '/images/rayon-boeuf.webp', 'Précisez la cuisson prévue pour adapter la découpe.'),
    ('bavette-flanchet', 'Boeuf', 'Bavette de flanchet', 19.99, NULL, '/images/bavette-flanchet.webp', 'À griller entière puis à émincer pour servir.'),
    ('basse-cote', 'Boeuf', 'Basse côte de bœuf', 18.99, NULL, '/images/basse-cote.webp', 'À demander en tranches pour le gril ou en morceaux pour un mijoté.'),
    ('macreuse', 'Boeuf', 'Macreuse', 18.99, NULL, '/images/macreuse.webp', 'Un morceau maigre de bœuf pour un bourguignon ou une cuisson longue en cocotte. Vous pouvez demander une découpe en cubes.'),
    ('jumeau-boeuf', 'Boeuf', 'Jumeau de bœuf', 18.99, NULL, '/images/jumeau-boeuf.webp', 'Précisez si vous préparez des biftecks ou un pot-au-feu.'),
    ('rond-gite', 'Boeuf', 'Rond de gîte', 22.99, NULL, '/images/rond-gite.webp', 'À rôtir en une pièce ou à demander en fines tranches.'),
    ('gite-boeuf', 'Boeuf', 'Gîte de bœuf', 19.99, NULL, '/images/gite-boeuf.webp', 'Pour un pot-au-feu, à faire mijoter avec les légumes.'),
    ('gite-noix', 'Boeuf', 'Gîte à la noix', 18.99, NULL, '/images/gite-noix.webp', 'À braiser en cocotte ou à préparer en rôti.'),
    ('paleron', 'Boeuf', 'Paleron de bœuf', 19.99, NULL, '/images/paleron.webp', 'Un morceau à braiser en cocotte avec des carottes et des oignons.'),
    ('collier-boeuf', 'Boeuf', 'Collier de bœuf', 15.99, NULL, '/images/collier-boeuf.webp', 'Pour les plats qui mijotent longtemps, en sauce ou en bouillon.'),
    ('jarret-boeuf', 'Boeuf', 'Jarret de bœuf', 15.99, NULL, '/images/jarret-boeuf.webp', 'Pour un pot-au-feu ou une chorba. Prévoyez une cuisson longue dans le bouillon.'),
    ('poitrine-boeuf', 'Boeuf', 'Poitrine de bœuf', 11.99, NULL, '/images/poitrine-boeuf.webp', 'À cuire lentement au four ou en bouillon avec des légumes.'),
    ('plat-de-cotes', 'Boeuf', 'Plat de côtes de bœuf', 11.99, NULL, '/images/plat-de-cotes.webp', 'Un morceau avec os pour donner du goût au bouillon du pot-au-feu.'),
    ('queue-boeuf', 'Boeuf', 'Queue de bœuf', 12.99, NULL, '/images/queue-boeuf.webp', 'À demander en tronçons pour une cuisson longue en cocotte.'),
    ('steak-hache', 'Boeuf', 'Bifteck haché', 18.99, 'Steak haché', '/images/steak-hache.webp', 'Du steak haché pur bœuf pour des burgers, des boulettes de kefta ou un hachis parmentier. Précisez le nombre de portions souhaité.'),
    ('filet-veau', 'Veau', 'Filet de veau', 35.99, NULL, '/images/filet-veau.webp', 'À demander en médaillons à poêler ou en pièce à rôtir.'),
    ('noix-veau', 'Veau', 'Noix de veau', 29.99, NULL, '/images/noix-veau.webp', 'Une pièce de la cuisse à commander entière ou à faire trancher.'),
    ('quasi-veau', 'Veau', 'Quasi de veau', 29.99, NULL, '/images/rayon-veau.webp', 'Pour un rôti au four ou une cuisson douce en cocotte.'),
    ('cote-filet-veau', 'Veau', 'Côte filet de veau', 22.99, NULL, '/images/cote-filet-veau.webp', 'À poêler avec une noix de beurre et des herbes.'),
    ('cote-veau', 'Veau', 'Côte de veau', 22.99, NULL, '/images/cote-veau.webp', 'Une côte avec os, à poêler ou à griller. Vous pouvez préciser l’épaisseur souhaitée au moment de la réservation.'),
    ('collier-veau', 'Veau', 'Collier de veau', 15.99, NULL, '/images/rayon-veau.webp', 'À demander en morceaux pour un sauté ou un tajine.'),
    ('cote-decouverte-veau', 'Veau', 'Côte découverte de veau', 18.99, NULL, '/images/cote-decouverte-veau.webp', 'À griller ou à dorer à la poêle avec son os.'),
    ('epaule-veau', 'Veau', 'Épaule de veau avec os', 16.99, 'Épaule de veau', '/images/epaule-veau.webp', 'Une pièce à braiser en cocotte ou à cuisiner en sauté avec des légumes.'),
    ('jarret-veau', 'Veau', 'Jarret de veau avec os', 16.99, 'Jarret de veau', '/images/jarret-veau.webp', 'Pour un osso buco, demandez des tranches épaisses à faire mijoter.'),
    ('poitrine-veau', 'Veau', 'Poitrine de veau', 17.99, NULL, '/images/rayon-veau.webp', 'À demander en morceaux pour un mijoté ou en une pièce à farcir.'),
    ('gigot-agneau', 'Agneau', 'Gigot d’agneau', 19.99, 'Gigot d''agneau', '/images/gigot-agneau.webp', 'Un gigot entier à rôtir et à partager. Indiquez le nombre de convives pour que le boucher vous conseille sur le poids de la pièce.'),
    ('gigot-raccourci', 'Agneau', 'Gigot raccourci d’agneau', 22.99, NULL, '/images/gigot-raccourci.webp', 'Le gigot sans la selle, à rôtir au four avec de l’ail et du romarin.'),
    ('cotes-filet', 'Agneau', 'Côtes filet d’agneau', 19.99, NULL, '/images/cotes-filet.webp', 'Côtes à griller ou à poêler. Précisez combien de personnes partageront le repas.'),
    ('cotelettes-agneau', 'Agneau', 'Côte d’agneau', 19.99, 'Côtelettes d''agneau', '/images/cotelettes-agneau.webp', 'Des côtelettes fraîches à griller avec une pointe d’ail et de romarin. Indiquez le nombre de côtelettes souhaité en plus du poids.'),
    ('cote-decouverte-agneau', 'Agneau', 'Côte découverte d’agneau', 19.99, NULL, '/images/cote-decouverte-agneau.webp', 'Une côte à griller au barbecue ou à la poêle.'),
    ('carre-agneau', 'Agneau', 'Carré d’agneau', 19.99, NULL, '/images/carre-agneau.webp', 'Des côtes réunies en une seule pièce à rôtir au four.'),
    ('epaule-agneau', 'Agneau', 'Épaule d’agneau', 17.99, 'Épaule d''agneau', '/images/epaule-agneau.webp', 'À rôtir au four avec des aromates ou à découper en morceaux pour un tajine.'),
    ('epaule-semi-desossee', 'Agneau', 'Épaule d’agneau semi-désossée', 19.99, NULL, '/images/epaule-semi-desossee.webp', 'Une partie des os est retirée pour faciliter la découpe après cuisson.'),
    ('collier-agneau', 'Agneau', 'Collier d’agneau', 17.99, 'Collier d''agneau', '/images/collier-agneau.webp', 'Un morceau à faire mijoter en tajine, en pot-au-feu ou en sauce. Précisez la taille des morceaux dans votre demande de découpe.'),
    ('poitrine-agneau', 'Agneau', 'Poitrine d’agneau', 16.99, NULL, '/images/poitrine-agneau.webp', 'À demander en morceaux pour un navarin ou un couscous.'),
    ('selle-agneau', 'Agneau', 'Selle d’agneau', 19.99, NULL, '/images/selle-agneau.webp', 'À rôtir au four. Précisez le nombre de convives pour choisir la taille de la pièce.');

-- Accepter les deux orthographes du rayon bœuf.
INSERT INTO "Category" (id, name, image, "updatedAt")
SELECT 'rayon-' || lower(rayon), rayon, '/images/rayon-' || lower(rayon) || '.webp', now()
FROM (SELECT DISTINCT rayon FROM tarifs_bouissa) AS t
WHERE NOT EXISTS (
    SELECT 1 FROM "Category" c WHERE lower(replace(c.name, 'œ', 'oe')) = lower(t.rayon)
);

-- Préserver les photos et descriptions personnalisées. Ne jamais convertir
-- un prix à la pièce en prix au kilo ni renommer deux articles à l'identique.
UPDATE "Article" a
SET name = t.nom, price = t.prix,
    image = CASE WHEN a.image = '/images/no-img.png' THEN t.photo ELSE a.image END,
    "updatedAt" = now()
FROM tarifs_bouissa t, "Category" c
WHERE c.id = a."categoryId"
  AND lower(replace(c.name, 'œ', 'oe')) = lower(t.rayon)
  AND lower(trim(a.unit)) = 'kg'
  AND (a.name = t.nom OR (a.name = t.ancien_nom AND NOT EXISTS (
      SELECT 1 FROM "Article" b WHERE b.name = t.nom
  )))
  AND (a.name <> t.nom OR a.price <> t.prix OR a.image = '/images/no-img.png');

INSERT INTO "Article" (id, name, unit, price, image, description, "updatedAt", "categoryId")
SELECT 'bouissa-' || t.code, t.nom, 'kg', t.prix, t.photo, t.description, now(), c.id
FROM tarifs_bouissa t
JOIN "Category" c ON lower(replace(c.name, 'œ', 'oe')) = lower(t.rayon)
WHERE NOT EXISTS (
    SELECT 1 FROM "Article" a WHERE a.name IN (t.nom, t.ancien_nom)
)
ON CONFLICT (name) DO NOTHING;
COMMIT;

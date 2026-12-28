-- Nettoyer toutes les tables (enfants avant parents)
TRUNCATE "RecipeStep" CASCADE;
TRUNCATE "RecipeIngredient" CASCADE;
TRUNCATE "Recipe" CASCADE;
TRUNCATE "OrderItem" CASCADE;
TRUNCATE "Order" CASCADE;
TRUNCATE "CartItem" CASCADE;
TRUNCATE "Cart" CASCADE;
TRUNCATE "Article" CASCADE;
TRUNCATE "Category" CASCADE;
TRUNCATE "User" CASCADE;
TRUNCATE "PromoCode" CASCADE;

-- Insérer des catégories de produits
INSERT INTO "Category" (id, name, image, featured, description, "createdAt", "updatedAt")
VALUES ('cat1', 'Boeuf', '/images/rayon-boeuf.webp', true,
        'Côtes, entrecôtes, bavettes, filets et autres morceaux nobles de bœuf, toujours frais et halal.', NOW(),
        NOW()),
       ('cat2', 'Agneau', '/images/rayon-agneau.webp',
        true, 'Gigots savoureux, côtelettes tendres et épaule d''agneau pour vos plats mijotés.', NOW(), NOW()),
       ('cat3', 'Volaille', '/images/rayon-volaille.webp',
        true, 'Ailes, pilons et escalopes de poulet vendus au poids.', NOW(), NOW()),
       ('cat4', 'Épices', '/images/rayon-epices.webp',
        true, 'Un assortiment d''épices authentiques pour relever vos viandes et plats maison.', NOW(), NOW()),
       ('cat5', 'Veau', '/images/rayon-veau.webp',
        true, 'Nos viandes de veau et plats maison.', NOW(), NOW());

-- Insérer des articles
INSERT INTO "Article" (id, name, unit, price, image, description, "createdAt", "updatedAt", "categoryId")
VALUES
    -- Boeuf
    ('art1', 'Entrecôte de bœuf', 'kg', 25.99, '/images/entrecote.webp', 'Une entrecôte de bœuf maturée à saisir à la poêle ou au gril. Précisez si vous préférez une pièce à partager ou plusieurs tranches.', NOW(), NOW(), 'cat1'),
    ('art2', 'Bifteck haché', 'kg', 18.99, '/images/steak-hache.webp', 'Du steak haché pur bœuf pour des burgers, des boulettes de kefta ou un hachis parmentier. Précisez le nombre de portions souhaité.', NOW(), NOW(), 'cat1'),
    -- Agneau
    ('art4', 'Côte d’agneau', 'kg', 19.99, '/images/cotelettes-agneau.webp', 'Des côtelettes fraîches à griller avec une pointe d’ail et de romarin. Indiquez le nombre de côtelettes souhaité en plus du poids.', NOW(), NOW(), 'cat2'),
    ('art5', 'Gigot d’agneau', 'kg', 19.99, '/images/gigot-agneau.webp', 'Un gigot entier à rôtir et à partager. Indiquez le nombre de convives pour que le boucher vous conseille sur le poids de la pièce.', NOW(), NOW(), 'cat2'),
    ('art12', 'Épaule d’agneau', 'kg', 17.99, '/images/epaule-agneau.webp', 'À rôtir au four avec des aromates ou à découper en morceaux pour un tajine.', NOW(), NOW(), 'cat2');

-- Autres morceaux de la grille du 28/12/2026
INSERT INTO "Article" (id, name, unit, price, image, description, "createdAt", "updatedAt", "categoryId")
VALUES
    ('bouissa-tende-tranche', 'Tende de tranche', 'kg', 24.99, '/images/tende-tranche.webp', 'À demander en steaks fins pour la poêle ou en une seule pièce pour un rôti.', NOW(), NOW(), 'cat1'),
    ('bouissa-filet-boeuf', 'Filet de bœuf', 'kg', 34.99, '/images/filet-boeuf.webp', 'À demander en médaillons pour la poêle ou en un seul morceau pour un rôti.', NOW(), NOW(), 'cat1'),
    ('bouissa-faux-filet', 'Faux-filet de bœuf', 'kg', 29.99, '/images/faux-filet.webp', 'Pour une cuisson à la poêle ou au gril. Indiquez l’épaisseur souhaitée pour vos tranches.', NOW(), NOW(), 'cat1'),
    ('bouissa-rumsteck', 'Rumsteck de bœuf', 'kg', 25.99, '/images/no-img.png', 'À griller en steak ou à saisir en fines lamelles pour un wok.', NOW(), NOW(), 'cat1'),
    ('bouissa-noix-entrecote', 'Noix d’entrecôte', 'kg', 25.99, '/images/no-img.png', 'Le cœur de l’entrecôte, à saisir à la poêle ou au gril.', NOW(), NOW(), 'cat1'),
    ('bouissa-aloyau-os', 'Aloyau à l’os', 'kg', 28.99, '/images/aloyau-os.webp', 'Pour une grillade à partager, précisez l’épaisseur souhaitée.', NOW(), NOW(), 'cat1'),
    ('bouissa-cote-boeuf', 'Côte de bœuf avec os', 'kg', 29.99, '/images/cote-boeuf.webp', 'Une pièce à partager au gril. Précisez le nombre de convives pour guider la découpe.', NOW(), NOW(), 'cat1'),
    ('bouissa-tranche-boeuf', 'Tranche de bœuf', 'kg', 29.99, '/images/tranche-boeuf.webp', 'Indiquez le nombre de tranches et leur épaisseur à la réservation.', NOW(), NOW(), 'cat1'),
    ('bouissa-aiguillette-baronne', 'Aiguillette baronne', 'kg', 19.99, '/images/aiguillette-baronne.webp', 'À faire rôtir entière ou à griller en tranches.', NOW(), NOW(), 'cat1'),
    ('bouissa-bavette-aloyau', 'Bavette d’aloyau', 'kg', 19.99, '/images/bavette-aloyau.webp', 'À saisir à la poêle et à servir avec des échalotes.', NOW(), NOW(), 'cat1'),
    ('bouissa-araignee-boeuf', 'Araignée de bœuf', 'kg', 19.99, '/images/no-img.png', 'Une petite pièce de bœuf à saisir rapidement au gril.', NOW(), NOW(), 'cat1'),
    ('bouissa-onglet-boeuf', 'Onglet de bœuf', 'kg', 22.99, '/images/onglet-boeuf.webp', 'À poêler puis à trancher dans le sens contraire des fibres.', NOW(), NOW(), 'cat1'),
    ('bouissa-dessous-palette', 'Dessous de palette de bœuf', 'kg', 24.99, '/images/dessous-palette-cru.webp', 'Pour une cuisson en cocotte, demandez une pièce entière ou des morceaux réguliers.', NOW(), NOW(), 'cat1'),
    ('bouissa-hampe-boeuf', 'Hampe de bœuf', 'kg', 19.99, '/images/hampe-boeuf.webp', 'À griller puis à couper en fines tranches à travers les fibres.', NOW(), NOW(), 'cat1'),
    ('bouissa-piece-paree', 'Pièce parée de bœuf', 'kg', 24.99, '/images/piece-paree.webp', 'Précisez la cuisson prévue pour adapter la découpe.', NOW(), NOW(), 'cat1'),
    ('bouissa-bavette-flanchet', 'Bavette de flanchet', 'kg', 19.99, '/images/bavette-flanchet.webp', 'À griller entière puis à émincer pour servir.', NOW(), NOW(), 'cat1'),
    ('bouissa-basse-cote', 'Basse côte de bœuf', 'kg', 18.99, '/images/basse-cote.webp', 'À demander en tranches pour le gril ou en morceaux pour un mijoté.', NOW(), NOW(), 'cat1'),
    ('bouissa-macreuse', 'Macreuse', 'kg', 18.99, '/images/no-img.png', 'Un morceau maigre de bœuf pour un bourguignon ou une cuisson longue en cocotte. Vous pouvez demander une découpe en cubes.', NOW(), NOW(), 'cat1'),
    ('bouissa-jumeau-boeuf', 'Jumeau de bœuf', 'kg', 18.99, '/images/no-img.png', 'Précisez si vous préparez des biftecks ou un pot-au-feu.', NOW(), NOW(), 'cat1'),
    ('bouissa-rond-gite', 'Rond de gîte', 'kg', 22.99, '/images/no-img.png', 'À rôtir en une pièce ou à demander en fines tranches.', NOW(), NOW(), 'cat1'),
    ('bouissa-gite-boeuf', 'Gîte de bœuf', 'kg', 19.99, '/images/gite-boeuf.webp', 'Pour un pot-au-feu, à faire mijoter avec les légumes.', NOW(), NOW(), 'cat1'),
    ('bouissa-gite-noix', 'Gîte à la noix', 'kg', 18.99, '/images/no-img.png', 'À braiser en cocotte ou à préparer en rôti.', NOW(), NOW(), 'cat1'),
    ('bouissa-paleron', 'Paleron de bœuf', 'kg', 19.99, '/images/paleron.webp', 'Un morceau à braiser en cocotte avec des carottes et des oignons.', NOW(), NOW(), 'cat1'),
    ('bouissa-collier-boeuf', 'Collier de bœuf', 'kg', 15.99, '/images/no-img.png', 'Pour les plats qui mijotent longtemps, en sauce ou en bouillon.', NOW(), NOW(), 'cat1'),
    ('bouissa-jarret-boeuf', 'Jarret de bœuf', 'kg', 15.99, '/images/jarret-boeuf.webp', 'Pour un pot-au-feu ou une chorba. Prévoyez une cuisson longue dans le bouillon.', NOW(), NOW(), 'cat1'),
    ('bouissa-poitrine-boeuf', 'Poitrine de bœuf', 'kg', 11.99, '/images/poitrine-boeuf.webp', 'À cuire lentement au four ou en bouillon avec des légumes.', NOW(), NOW(), 'cat1'),
    ('bouissa-plat-de-cotes', 'Plat de côtes de bœuf', 'kg', 11.99, '/images/plat-de-cotes.webp', 'Un morceau avec os pour donner du goût au bouillon du pot-au-feu.', NOW(), NOW(), 'cat1'),
    ('bouissa-queue-boeuf', 'Queue de bœuf', 'kg', 12.99, '/images/queue-boeuf.webp', 'À demander en tronçons pour une cuisson longue en cocotte.', NOW(), NOW(), 'cat1'),
    ('bouissa-filet-veau', 'Filet de veau', 'kg', 35.99, '/images/filet-veau-decoupe.webp', 'À demander en médaillons à poêler ou en pièce à rôtir.', NOW(), NOW(), 'cat5'),
    ('bouissa-noix-veau', 'Noix de veau', 'kg', 29.99, '/images/no-img.png', 'Une pièce de la cuisse à commander entière ou à faire trancher.', NOW(), NOW(), 'cat5'),
    ('bouissa-quasi-veau', 'Quasi de veau', 'kg', 29.99, '/images/no-img.png', 'Pour un rôti au four ou une cuisson douce en cocotte.', NOW(), NOW(), 'cat5'),
    ('bouissa-cote-filet-veau', 'Côte filet de veau', 'kg', 22.99, '/images/cote-filet-veau.webp', 'À poêler avec une noix de beurre et des herbes.', NOW(), NOW(), 'cat5'),
    ('bouissa-cote-veau', 'Côte de veau', 'kg', 22.99, '/images/cote-veau.webp', 'Une côte avec os, à poêler ou à griller. Vous pouvez préciser l’épaisseur souhaitée au moment de la réservation.', NOW(), NOW(), 'cat5'),
    ('bouissa-collier-veau', 'Collier de veau', 'kg', 15.99, '/images/no-img.png', 'À demander en morceaux pour un sauté ou un tajine.', NOW(), NOW(), 'cat5'),
    ('bouissa-cote-decouverte-veau', 'Côte découverte de veau', 'kg', 18.99, '/images/no-img.png', 'À griller ou à dorer à la poêle avec son os.', NOW(), NOW(), 'cat5'),
    ('bouissa-epaule-veau', 'Épaule de veau avec os', 'kg', 16.99, '/images/no-img.png', 'Une pièce à braiser en cocotte ou à cuisiner en sauté avec des légumes.', NOW(), NOW(), 'cat5'),
    ('bouissa-jarret-veau', 'Jarret de veau avec os', 'kg', 16.99, '/images/jarret-veau.webp', 'Pour un osso buco, demandez des tranches épaisses à faire mijoter.', NOW(), NOW(), 'cat5'),
    ('bouissa-poitrine-veau', 'Poitrine de veau', 'kg', 17.99, '/images/no-img.png', 'À demander en morceaux pour un mijoté ou en une pièce à farcir.', NOW(), NOW(), 'cat5'),
    ('bouissa-gigot-raccourci', 'Gigot raccourci d’agneau', 'kg', 22.99, '/images/no-img.png', 'Le gigot sans la selle, à rôtir au four avec de l’ail et du romarin.', NOW(), NOW(), 'cat2'),
    ('bouissa-cotes-filet', 'Côtes filet d’agneau', 'kg', 19.99, '/images/cotes-filet.webp', 'Côtes à griller ou à poêler. Précisez combien de personnes partageront le repas.', NOW(), NOW(), 'cat2'),
    ('bouissa-cote-decouverte-agneau', 'Côte découverte d’agneau', 'kg', 19.99, '/images/no-img.png', 'Une côte à griller au barbecue ou à la poêle.', NOW(), NOW(), 'cat2'),
    ('bouissa-carre-agneau', 'Carré d’agneau', 'kg', 19.99, '/images/carre-agneau.webp', 'Des côtes réunies en une seule pièce à rôtir au four.', NOW(), NOW(), 'cat2'),
    ('bouissa-epaule-semi-desossee', 'Épaule d’agneau semi-désossée', 'kg', 19.99, '/images/no-img.png', 'Une partie des os est retirée pour faciliter la découpe après cuisson.', NOW(), NOW(), 'cat2'),
    ('bouissa-collier-agneau', 'Collier d’agneau', 'kg', 17.99, '/images/collier-agneau.webp', 'Un morceau à faire mijoter en tajine, en pot-au-feu ou en sauce. Précisez la taille des morceaux dans votre demande de découpe.', NOW(), NOW(), 'cat2'),
    ('bouissa-poitrine-agneau', 'Poitrine d’agneau', 'kg', 16.99, '/images/poitrine-agneau.webp', 'À demander en morceaux pour un navarin ou un couscous.', NOW(), NOW(), 'cat2'),
    ('bouissa-selle-agneau', 'Selle d’agneau', 'kg', 19.99, '/images/no-img.png', 'À rôtir au four. Précisez le nombre de convives pour choisir la taille de la pièce.', NOW(), NOW(), 'cat2');

-- Tarifs indicatifs TTC du rayon Épices et des trois références de poulet de bmarket.fr
INSERT INTO "Article" (id, name, unit, price, image, description, "createdAt", "updatedAt", "categoryId")
VALUES
    ('cmkwwh9c8000hqx01xm0a8rna', 'Ail en poudre', '100g', 2.50, '/images/ail-poudre.webp', 'De l’ail déshydraté finement moulu pour les marinades, les sauces et les boulettes de viande.', NOW(), NOW(), 'cat4'),
    ('cmkwwixf5000iqx011njefrc1', 'Ail semoule', '100g', 2.50, '/images/ail-semoule.webp', 'L’ail en semoule garde un grain plus marqué que la poudre. À essayer dans une marinade pour brochettes de bœuf.', NOW(), NOW(), 'cat4'),
    ('cmkwwnd8z000jqx01q583pni9', 'Assaisonnement kefta', '100g', 4.50, '/images/kefta.webp', 'Pour les boulettes et les brochettes de kefta. Mélangez les épices à la viande hachée avant de la façonner.', NOW(), NOW(), 'cat4'),
    ('cmkwwdkld000gqx0125w4qmek', 'Cannelle moulue 100 g', '100g', 2.50, '/images/cannelle.webp', 'Cannelle en poudre pour les tajines et les plats sucrés-salés. Une pincée suffit pour parfumer une sauce.', NOW(), NOW(), 'cat4'),
    ('art9', 'Cumin moulu', '100g', 2.50, '/images/cumin.webp', 'Le cumin moulu parfume la kefta, les brochettes de bœuf et la semoule. Ajoutez-le à la viande avant de former les boulettes.', NOW(), NOW(), 'cat4'),
    ('cmkwwv0b6000mqx01eof6e2q3', 'Épices pour poulet', '100g', 4.90, '/images/epices-poulet.webp', 'Un assaisonnement pour le poulet rôti, les pilons et les ailes. À mélanger avec un peu d’huile pour enrober les morceaux.', NOW(), NOW(), 'cat4'),
    ('cmkwwr48f000kqx01b36oxnak', 'Épices tex-mex', '100g', 4.50, '/images/tex-mex.webp', 'Pour les fajitas et les grillades. Ce mélange réunit oignon, piment, tomate, coriandre, thym, gingembre, muscade, cumin, girofle, carvi et origan.', NOW(), NOW(), 'cat4'),
    ('art8', 'Mélange Ras el hanout', '100g', 3.50, '/images/ras-el-hanout.webp', 'Ce mélange d’épices parfume le bouillon d’un couscous, un tajine d’agneau ou une marinade pour poulet.', NOW(), NOW(), 'cat4'),
    ('cmkwwt73d000lqx01yd1q6f14', 'Piment doux', '100g', 4.90, '/images/piment-doux.webp', 'Aussi appelé paprika, le piment doux apporte une couleur rouge aux marinades, aux sauces et aux grillades.', NOW(), NOW(), 'cat4'),
    ('art10', 'Semoule fine', 'kg', 3.90, '/images/semoule.webp', 'Semoule fine pour accompagner une kefta en sauce ou des légumes mijotés. Le poids réservé correspond à la semoule sèche.', NOW(), NOW(), 'cat4'),
    ('cmkvnbfcq0000qx018gcni9y0', 'Aile de poulet', 'kg', 4.90, '/images/aile-poulet.webp', 'Pour des ailes rôties au four ou grillées, préparez une marinade au citron, à l’ail et au paprika.', NOW(), NOW(), 'cat3'),
    ('art7', 'Escalopes de poulet', 'kg', 10.99, '/images/escalopes-poulet.webp', 'À poêler entières ou à détailler en lamelles pour un chawarma. Indiquez le nombre d’escalopes ou la découpe souhaitée.', NOW(), NOW(), 'cat3'),
    ('cmkxwnowv000oqx01zafjfevc', 'Pilon de poulet', 'kg', 3.90, '/images/pilon-poulet.webp', 'Des pilons frais à rôtir avec des pommes de terre ou à faire mijoter dans une sauce aux poivrons et à la tomate.', NOW(), NOW(), 'cat3');

-- Insérer des codes promos
INSERT INTO "PromoCode" (id, code, discount, "startDate", "endDate", "maxUses", "useCount", active, "createdAt", "updatedAt")
VALUES ('promo1', 'PROMO10', 10, NOW(), NOW() + INTERVAL '30 days', 100, 0, true, NOW(), NOW()),
       ('promo2', 'PROMO20', 20, NOW(), NOW() + INTERVAL '15 days', 50, 0, true, NOW(), NOW());

-- Insérer des utilisateurs (avec mot de passe hashé)
INSERT INTO "User" (id, firstname, lastname, email, phone, password, "isAdmin", "createdAt", "updatedAt")
VALUES ('user1', 'Mohammed', 'Benali', 'mohammed.benali@example.com', '+33123456789', '$2a$12$LQV3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPHAF9fLJgJ2.', false, NOW(), NOW()),
       ('user2', 'Sarah', 'Dubois', 'sarah.dubois@example.com', '+33987654321', '$2a$12$LQV3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPHAF9fLJgJ2.', false, NOW(), NOW()),
       ('user3', 'Admin', 'User', 'admin@example.com', '+33123123123', '$2a$12$LQV3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPHAF9fLJgJ2.', true, NOW(), NOW());

-- Insérer des commandes
INSERT INTO "Order" (id, "userId", total, status, "createdAt", "updatedAt", firstname, lastname, email, phone, "promoCodeId")
VALUES (1, 'user1', 95.70, 'PENDING', NOW(), NOW(), 'Mohammed', 'Benali', 'mohammed.benali@example.com', '+33123456789', 'promo1'),
       (2, 'user2', 47.85, 'COMPLETED', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day', 'Sarah', 'Dubois', 'sarah.dubois@example.com', '+33987654321', 'promo2');

-- Insérer des recettes
INSERT INTO "Recipe" (id, title, description, image, category, "prepTime", "cookTime", servings, difficulty, tags, featured, "forEvents", calories, protein, carbs, fat, "createdAt", "updatedAt")
VALUES
    ('recipe1', 'Bœuf bourguignon',
     'Un classique de la cuisine française, tendre et savoureux, parfait pour les repas du quotidien.',
     '/images/no-img.png',
     'plat-principal', 30, 180, 6, 'moyen',
     ARRAY['boeuf', 'français', 'mijoté'], true, false, 520, 38, 18, 28, NOW(), NOW()),

    ('recipe2', 'Poulet rôti aux épices',
     'Un poulet juteux et parfumé aux épices orientales, idéal pour un repas familial rapide.',
     '/images/no-img.png',
     'plat-principal', 15, 75, 4, 'facile',
     ARRAY['poulet', 'rôti', 'familial', 'oriental'], true, false, 380, 42, 2, 22, NOW(), NOW()),

    ('recipe3', 'Couscous royal',
     'Un plat convivial et généreux pour régaler famille et amis lors de vos grandes tablées.',
     '/images/no-img.png',
     'plat-principal', 45, 120, 8, 'difficile',
     ARRAY['agneau', 'poulet', 'merguez', 'oriental', 'événement'], false, true, 650, 45, 55, 28, NOW(), NOW()),

    ('recipe4', 'Tajine d''agneau aux pruneaux',
     'Un plat traditionnel marocain sucré-salé, savoureux et parfumé.',
     'https://res.cloudinary.com/ddqrywesr/image/upload/v1743626541/hcutdkicydtpwwt5epcj.png',
     'plat-principal', 30, 120, 4, 'moyen',
     ARRAY['agneau', 'oriental', 'mijoté'], true, false, 450, 35, 30, NULL, NOW(), NOW()),

    ('recipe5', 'Kefta grillée',
     'Boulettes de viande hachée aux épices, rapides à préparer pour l''apéritif ou le quotidien.',
     '/images/no-img.png',
     'entrée', 20, 10, 6, 'facile',
     ARRAY['boeuf', 'oriental', 'apéritif', 'rapide'], false, false, 280, 22, NULL, 18, NOW(), NOW());

-- Ingrédients des recettes
INSERT INTO "RecipeIngredient" (id, "recipeId", name, "displayQuantity", position, "articleId", "cartQuantity")
VALUES
    -- Bœuf bourguignon
    ('ring1', 'recipe1', 'Bœuf à bourguignon', '1 kg', 1, NULL, NULL),
    ('ring2', 'recipe1', 'Carottes', '4', 2, NULL, NULL),
    ('ring3', 'recipe1', 'Oignons', '2', 3, NULL, NULL),
    ('ring4', 'recipe1', 'Ail', '3 gousses', 4, NULL, NULL),
    ('ring5', 'recipe1', 'Herbes de Provence', '1 sachet', 5, NULL, NULL),

    -- Poulet rôti aux épices
    ('ring6', 'recipe2', 'Poulet entier', '1 pièce', 1, NULL, NULL),
    ('ring7', 'recipe2', 'Mélange Ras el hanout', '2 cuillères à soupe', 2, 'art8', 1),
    ('ring8', 'recipe2', 'Huile d''olive', '3 cuillères à soupe', 3, NULL, NULL),
    ('ring9', 'recipe2', 'Thym', 'quelques branches', 4, NULL, NULL),
    ('ring10', 'recipe2', 'Citron', '1', 5, NULL, NULL),

    -- Couscous royal
    ('ring11', 'recipe3', 'Épaule d''agneau', '800 g', 1, 'art12', 1),
    ('ring12', 'recipe3', 'Poulet entier', '1 pièce', 2, NULL, NULL),
    ('ring13', 'recipe3', 'Merguez', '8 pièces', 3, NULL, NULL),
    ('ring14', 'recipe3', 'Semoule fine', '500 g', 4, 'art10', 0.5),
    ('ring15', 'recipe3', 'Légumes à couscous', 'assortiment', 5, NULL, NULL),
    ('ring16', 'recipe3', 'Pois chiches', '200 g', 6, NULL, NULL),

    -- Tajine d'agneau aux pruneaux
    ('ring17', 'recipe4', 'Épaule d''agneau', '800 g', 1, 'art12', 1),
    ('ring18', 'recipe4', 'Mélange Ras el hanout', '1 sachet', 2, 'art8', 1),
    ('ring19', 'recipe4', 'Cumin moulu', '1 cuillère à café', 3, 'art9', 1),
    ('ring20', 'recipe4', 'Huile d''olive', '3 cuillères à soupe', 4, NULL, NULL),
    ('ring21', 'recipe4', 'Pruneaux', '200 g', 5, NULL, NULL),
    ('ring22', 'recipe4', 'Miel', '2 cuillères à soupe', 6, NULL, NULL),
    ('ring23', 'recipe4', 'Oignons', '2', 7, NULL, NULL),

    -- Kefta grillée
    ('ring24', 'recipe5', 'Steak haché', '500 g', 1, 'art2', 1),
    ('ring25', 'recipe5', 'Cumin moulu', '1 cuillère à café', 2, 'art9', 1),
    ('ring26', 'recipe5', 'Oignon', '1', 3, NULL, NULL),
    ('ring27', 'recipe5', 'Persil', '1 bouquet', 4, NULL, NULL);

-- Étapes des recettes
INSERT INTO "RecipeStep" (id, "recipeId", description, position)
VALUES
    -- Bœuf bourguignon
    ('rstep1', 'recipe1', 'Coupez le bœuf en gros morceaux et faites-le revenir dans une cocotte avec un peu d''huile jusqu''à coloration.', 1),
    ('rstep2', 'recipe1', 'Ajoutez les oignons émincés, l''ail et les carottes coupées en rondelles. Faites revenir 5 minutes.', 2),
    ('rstep3', 'recipe1', 'Couvrez d''eau ou de bouillon, ajoutez les herbes et laissez mijoter à feu doux pendant 2h30 à 3h.', 3),
    ('rstep4', 'recipe1', 'Rectifiez l''assaisonnement et servez bien chaud avec des pommes de terre ou du pain.', 4),

    -- Poulet rôti aux épices
    ('rstep5', 'recipe2', 'Mélangez le Ras el hanout avec l''huile d''olive, le sel et le poivre pour former une marinade.', 1),
    ('rstep6', 'recipe2', 'Badigeonnez le poulet entier avec la marinade, en insistant sous la peau et à l''intérieur.', 2),
    ('rstep7', 'recipe2', 'Placez le thym et le citron dans la cavité du poulet.', 3),
    ('rstep8', 'recipe2', 'Enfournez à 180°C pendant 1h15, en arrosant régulièrement. Laissez reposer 10 minutes avant de servir.', 4),

    -- Couscous royal
    ('rstep9', 'recipe3', 'Faites revenir les morceaux d''agneau et le poulet dans une grande cocotte avec les épices.', 1),
    ('rstep10', 'recipe3', 'Ajoutez de l''eau et laissez mijoter 1h30. Ajoutez les merguez 15 minutes avant la fin.', 2),
    ('rstep11', 'recipe3', 'Préparez la semoule en la mouillant et en la travaillant à la vapeur trois fois.', 3),
    ('rstep12', 'recipe3', 'Disposez la semoule en couronne, placez les viandes et les légumes au centre. Servez chaud.', 4),

    -- Tajine d'agneau aux pruneaux
    ('rstep13', 'recipe4', 'Coupez l''épaule d''agneau en morceaux et faites-la dorer dans l''huile d''olive.', 1),
    ('rstep14', 'recipe4', 'Ajoutez les oignons émincés, le Ras el hanout et le cumin. Mélangez bien.', 2),
    ('rstep15', 'recipe4', 'Versez de l''eau chaude à mi-hauteur et laissez mijoter 1h30 à feu doux.', 3),
    ('rstep16', 'recipe4', 'Ajoutez les pruneaux et le miel, poursuivez la cuisson 30 minutes. Servez avec de la semoule.', 4),

    -- Kefta grillée
    ('rstep17', 'recipe5', 'Mélangez le steak haché avec l''oignon râpé, le cumin, le sel et le poivre.', 1),
    ('rstep18', 'recipe5', 'Formez des boulettes ou des brochettes avec la préparation.', 2),
    ('rstep19', 'recipe5', 'Faites griller à feu vif 8 à 10 minutes en retournant régulièrement.', 3),
    ('rstep20', 'recipe5', 'Servez chaud avec du persil frais et du pain pita.', 4);

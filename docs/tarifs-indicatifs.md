# Tarifs de la boucherie Bouissa

## Prix mis à jour le 28/12/2026

La boutique a communiqué 51 prix TTC au kilo, dont 30 pour le bœuf, 10 pour le veau et 11 pour l’agneau. Un astérisque (*) suit le montant sur les fiches et dans le panier. La [grille de référence](../src/lib/shop-prices.ts) associe chaque libellé au prix communiqué. Si le prix, le nom ou l’unité ne correspond plus, l’étoile disparaît. La date ne change pas lors d’une simple modification de photo.

Pour toutes les réservations, le montant final dépend du prix en vigueur au retrait et de la pesée en boutique.

### Bœuf

| Morceau | Prix TTC au kg |
| --- | ---: |
| Tende de tranche | 24,99 € |
| Filet de bœuf | 34,99 € |
| Faux-filet de bœuf | 29,99 € |
| Rumsteck de bœuf | 25,99 € |
| Entrecôte de bœuf | 25,99 € |
| Noix d’entrecôte | 25,99 € |
| Aloyau à l’os | 28,99 € |
| Côte de bœuf avec os | 29,99 € |
| Tranche de bœuf | 29,99 € |
| Aiguillette baronne | 19,99 € |
| Bavette d’aloyau | 19,99 € |
| Araignée de bœuf | 19,99 € |
| Onglet de bœuf | 22,99 € |
| Dessous de palette de bœuf | 24,99 € |
| Hampe de bœuf | 19,99 € |
| Pièce parée de bœuf | 24,99 € |
| Bavette de flanchet | 19,99 € |
| Basse côte de bœuf | 18,99 € |
| Macreuse | 18,99 € |
| Jumeau de bœuf | 18,99 € |
| Rond de gîte | 22,99 € |
| Gîte de bœuf | 19,99 € |
| Gîte à la noix | 18,99 € |
| Paleron de bœuf | 19,99 € |
| Collier de bœuf | 15,99 € |
| Jarret de bœuf | 15,99 € |
| Poitrine de bœuf | 11,99 € |
| Plat de côtes de bœuf | 11,99 € |
| Queue de bœuf | 12,99 € |
| Bifteck haché | 18,99 € |

### Veau

| Morceau | Prix TTC au kg |
| --- | ---: |
| Filet de veau | 35,99 € |
| Noix de veau | 29,99 € |
| Quasi de veau | 29,99 € |
| Côte filet de veau | 22,99 € |
| Côte de veau | 22,99 € |
| Collier de veau | 15,99 € |
| Côte découverte de veau | 18,99 € |
| Épaule de veau avec os | 16,99 € |
| Jarret de veau avec os | 16,99 € |
| Poitrine de veau | 17,99 € |

### Agneau

| Morceau | Prix TTC au kg |
| --- | ---: |
| Gigot d’agneau | 19,99 € |
| Gigot raccourci d’agneau | 22,99 € |
| Côtes filet d’agneau | 19,99 € |
| Côte d’agneau | 19,99 € |
| Côte découverte d’agneau | 19,99 € |
| Carré d’agneau | 19,99 € |
| Épaule d’agneau | 17,99 € |
| Épaule d’agneau semi-désossée | 19,99 € |
| Collier d’agneau | 17,99 € |
| Poitrine d’agneau | 16,99 € |
| Selle d’agneau | 19,99 € |

Le bifteck haché reprend la fiche du steak haché, et la côte d’agneau celle des côtelettes. Le jarret et l’épaule de veau sont précisés avec os. La noix de veau, l’escalope, le rôti et les morceaux pour blanquette sont des références distinctes.

## Prix indicatifs de bmarket.fr

Relevé du 28/12/2026 sur les pages [Épices](https://bmarket.fr/products?category=%C3%89pices) et [Volaille](https://bmarket.fr/products?category=Volaille). Les 13 articles ci-dessous restent sans astérisque. Les montants ne sont pas synchronisés avec le site public.

| Produit | Prix TTC | Unité de vente |
| --- | ---: | --- |
| Ail en poudre, ail semoule, cannelle moulue, cumin moulu | 2,50 € | 100 g |
| Ras el hanout | 3,50 € | 100 g |
| Assaisonnement kefta, épices tex-mex | 4,50 € | 100 g |
| Épices pour poulet, piment doux | 4,90 € | 100 g |
| Semoule fine | 3,90 € | kg |
| Aile de poulet | 4,90 € | kg |
| Pilon de poulet | 3,90 € | kg |
| Escalopes de poulet | 10,99 € | kg |

## Mise à jour du catalogue

La [migration du 28 décembre](../prisma/migrations/20261228173000_tarifs_bouissa/migration.sql) conserve les identifiants des produits connus, leurs photos personnalisées, les liens avec les recettes et les paniers ainsi que les montants des commandes enregistrées. Elle ajoute les morceaux manquants de la grille.

L’[archivage des anciens articles](../prisma/migrations/20261228180000_catalogue_prix_confirmes/migration.sql) conserve à la vente les 51 tarifs confirmés et les 13 produits d’épicerie et de volaille. Les autres articles disparaissent du catalogue et du panier visible sans supprimer les données des clients. Les recettes restent lisibles. Seuls les ingrédients en vente peuvent être ajoutés au panier.

La [grille des épices et du poulet](../prisma/migrations/20261228203000_epices_volaille_bmarket/migration.sql) complète les références manquantes et met à jour leurs prix indicatifs. Les liens existants avec les recettes et les commandes sont conservés.

Pour une future grille, créer une nouvelle migration et mettre à jour la grille de référence et sa date. Ne jamais utiliser `prisma/populate.sql` pour actualiser une boutique existante, car ce script efface les données.

Dans [Produits](https://bmarket.fr/admin/article), toucher le prix pour saisir le nouveau tarif avec une virgule ou un point. Si quelqu’un a modifié la fiche entre-temps, actualiser la page avant de réessayer. Dans **Fiches à compléter**, vérifier les découpes et prix avant publication. Seules les références cochées sont ajoutées. Chaque proposition possède une photo remplaçable.

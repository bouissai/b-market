# Photographies de B Market

## Boutique

La vitrine à côté du texte « Au comptoir de la boucherie Bouissa » et les préparations de fête sont des photographies de la boutique. Les fichiers publics sont recadrés, redimensionnés et encodés en WebP sans métadonnées de prise de vue. La dominante rose de l’éclairage de la vitrine a été atténuée sur certaines photos. Les originaux restent hors du dépôt.

| Fichier dans `public/images/` | Photo fournie par la boutique |
| --- | --- |
| comptoir-bouissa.webp | AFB58398-BD17-4B4E-94DE-90CD13D60B61.JPG |
| experiences.webp | IMG_3241.HEIC |
| rayon-boeuf.webp | IMG_3242.HEIC |
| rayon-volaille.webp | IMG_8255.heic |
| cuisse-poulet.webp | IMG_8253.heic |
| escalope-veau.webp | IMG_2504.HEIC (plateau de noix de veau, étiquette visible sur IMG_2509.HEIC) |

## Photos d’illustration

Les autres photographies de la couverture, des rayons et des produits proviennent d’[Unsplash](https://unsplash.com/license), de [Pexels](https://www.pexels.com/license/), de Wikimedia Commons, de Flickr, d’Open Food Facts, de la plateforme éducative polonaise ZPE ou du manuel de découpe de l’INAC uruguayen. L’auteur, la page d’origine et la licence de chaque photo sont dans [le registre des crédits](../src/app/%28site%29/mentions-legales/photos.json). La clé correspond au nom du fichier sans l’extension WebP. Les crédits sont publiés dans [Mentions légales, rubrique Crédits photos](https://bmarket.fr/mentions-legales#photos). Les adaptations sous CC BY-SA restent sous leur licence d’origine.

## Catalogue après la mise à jour du 1er janvier 2027

Les 51 premières fiches de bœuf, de veau et d’agneau ont été contrôlées dans le catalogue et en grand format. La vérification porte sur la netteté de la viande, la concordance avec les légendes d’origine et la découpe annoncée, y compris les variantes avec ou sans os. Les photos illustrent la découpe sans certifier l’origine du lot vendu.

| Rayon | Photo conservée | Photo à venir | Total |
| --- | ---: | ---: | ---: |
| Bœuf | 30 | 2 | 32 |
| Veau | 5 | 8 | 13 |
| Agneau | 9 | 4 | 13 |
| Volaille | 6 | 5 | 11 |
| Épices et épicerie | 15 | 2 | 17 |
| **Total** | **65** | **21** | **86** |

Le poulet rôti relève de la rôtisserie. Le catalogue ne présente aucune viande cuite. Les photos de la cuisse de poulet crue sur planche et du foie de volaille sont de Marco Verch, sous CC BY 2.0. Les quatre foies et le cœur d’agneau ont chacun une photographie dédiée. Le logo reste en place pour les volailles Label Rouge, les découpes de dinde, les saucisses, les merguez, les paupiettes et les deux formats de tortillas, faute de photo vérifiée.

Les dix premières photos du rayon Épices remplacent les vues des emballages de bmarket.fr. Pour la kefta, le tex-mex et le poulet, les photographies illustrent des épices utilisées en cuisine. Elles ne décrivent pas la composition exacte du sachet vendu. Le ras el hanout est présenté dans un bol. La semoule de blé dur et l’ail granulé sont photographiés sur une cuillère.

Les ailes, les escalopes et les pilons de poulet sont présentés crus. La photo des [pilons de Tamorlan](https://commons.wikimedia.org/wiki/File:Muslos_de_Pollo.jpg) a été recadrée et sa balance des blancs corrigée pour atténuer la dominante rouge de l’éclairage. Elle reste sous [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

En l’absence d’une photo dédiée, conserver `/images/no-img.png`. La carte et la fiche affichent le logo B Market avec « Photo à venir ». Le partage de la fiche utilise le monogramme. Les vues des rayons sont réservées aux catégories.

Pour ajouter une photo, choisir un cliché net du morceau cru, sans emballage ni étiquette de prix, de préférence sur fond blanc. Vérifier les droits d’utilisation commerciale et ajouter le crédit nécessaire. Une fois la photo affectée au produit, elle remplace automatiquement le logo et la mention. Ne pas générer d’image de viande ou de la boutique par IA.

### Sept découpes de bœuf documentées le 1er janvier 2027

Les sept photographies du [manuel de l’INAC de 2023](https://www.inac.uy/innovaportal/file/24838/1/manual-uruguayo-de-cortes-bovinos.pdf) ont été extraites en résolution native puis converties en WebP. Les pièces sont présentées crues et sans emballage sur fond blanc. La [page 4 du PDF](https://www.inac.uy/innovaportal/file/24838/1/manual-uruguayo-de-cortes-bovinos.pdf#page=4) autorise la reproduction des contenus en citant la source, hors extraits de normes tierces. Les illustrations proviennent du manuel. La [nomenclature bovine de la CEE-ONU](https://unece.org/sites/default/files/2024-03/Bovine_326F_2004.pdf#page=24) permet de recouper les numéros de découpe. Chaque fiche conserve son unité et son prix. La [migration](../prisma/migrations/20270101010000_photos_boeuf_inac/migration.sql) conserve les photos personnalisées et les fiches archivées.

| Fiche | Découpe illustrée | Page du PDF |
| --- | --- | ---: |
| Gîte à la noix | Cuadrada, 2050 | 88 |
| Rumsteck de bœuf | Cœur de rumsteck, 2093 | 94 |
| Rond de gîte | Peceto, 2040 | 97 |
| Araignée de bœuf | Arañita, Spider steak | 105 |
| Collier de bœuf | Collier sans os, 2280 | 119 |
| Macreuse | Boule de macreuse, 2302 | 122 |
| Jumeau de bœuf | Jumeau à bifteck, 2310 | 125 |

Pour le bœuf, il reste à photographier la noix d’entrecôte seule et les merguez. L’illustration de la noix d’entrecôte isolée dans le manuel reste trop petite pour une fiche produit.

### Archives du contrôle du 28 décembre 2026

Le quasi de veau avait déjà le logo. Les 17 autres photos ont été retirées des fiches. Les liens permettent de contrôler la source des anciens clichés.

| Morceau | Motif |
| --- | --- |
| [Araignée de bœuf](https://world.openfoodfacts.org/product/2289988036012) | Le gros plan sous film masque la forme et les fibres de l’araignée. |
| [Collier de bœuf](https://world.openfoodfacts.org/product/0201510100895) | Le film et les reflets rendent les contours du collier peu lisibles. |
| [Gîte à la noix](https://world.openfoodfacts.org/product/2866971079968) | Le gros plan de 325 × 260 pixels ne permet plus de distinguer la pièce. |
| [Jumeau de bœuf](https://world.openfoodfacts.org/product/01121109) | La source de 320 × 256 pixels est floue une fois agrandie sur la fiche. |
| [Macreuse](https://www.flickr.com/photos/83951909@N04/7686217966/) | La source désigne le bloc d’épaule, sans isoler la macreuse. L’image est très granuleuse. |
| [Noix d’entrecôte](https://commons.wikimedia.org/wiki/File:Grillfleisch_Rindersteak_Ribeye_%2826152657274%29.jpg) | La photo montre des entrecôtes avec les muscles périphériques. La fiche décrit le cœur seul. |
| [Rond de gîte](https://world.openfoodfacts.org/product/0201482306516) | Le détail du steak sous film perd trop de netteté sur la fiche agrandie. |
| [Rumsteck de bœuf](https://unsplash.com/photos/two-steaks-on-a-plate-with-parsley-U5lLwx17rWs) | La source identifie des steaks sans confirmer le rumsteck. |
| [Collier de veau](https://zpe.gov.pl/a/charakterystyka-elementow-kulinarnych-miesa/D1Fxw4ZsH) | La découpe est documentée, mais l’image extraite du film reste floue à la taille de la fiche. |
| [Côte découverte de veau](https://www.flickr.com/photos/stuart_spivack/297551109/) | La photo montre des côtes de longe. Rien ne permet d’identifier une côte découverte. |
| [Noix de veau](https://commons.wikimedia.org/wiki/File:Kalbsnuss.jpg) | La source désigne une Kalbsnuss, qui correspond à la noix pâtissière dans le guide de découpe. |
| [Poitrine de veau](https://world.openfoodfacts.org/product/2863517000004) | Le produit photographié est étiqueté tendron, distinct de la poitrine en boucherie. |
| Quasi de veau | La première photo était floue, la suivante montrait un emballage. |
| [Épaule de veau avec os](https://www.flickr.com/photos/mesohungry/3916914181/) | L’extrait de 465 × 162 pixels devient très flou et ne montre qu’une partie de l’os. |
| [Côte découverte d’agneau](https://www.flickr.com/photos/stuartwebster/4853535661/) | Le cliché de côtelettes ne permet pas de reconnaître la côte découverte. |
| [Gigot raccourci d’agneau](https://www.flickr.com/photos/tedkerwin/7167422905/) | La source indique seulement un gigot. Le retrait de la selle ne peut pas être confirmé. |
| [Selle d’agneau](https://www.flickr.com/photos/beckayork/4279900632/) | Le cliché montre des doubles côtes filet de type Barnsley. La fiche concerne la selle de gigot. |
| [Épaule d’agneau semi-désossée](https://commons.wikimedia.org/wiki/File:Paletillas_de_cordero.jpg) | Le cliché montre deux épaules sans confirmer le désossage partiel. |

Pour vérifier les découpes, consulter les guides de la filière sur [les morceaux du veau](https://www.la-viande.fr/cuisine-achat/cuisiner-viande/cuisiner-veau/morceaux/poitrine-veau), [la selle et les doubles côtes filet](https://www.la-viande.fr/sites/default/files/documentheque/la_viande_d_agneau_les_morceaux.pdf) et [la découpe Barnsley](https://ahdb.org.uk/fully-trimmed-barnsley-chop). Le [guide multilingue du veau](https://hollandmeat.com/cuts/veal/) distingue la noix et la noix pâtissière.

### Photos conservées

Le filet de veau est en médaillons et le collier d’agneau est présenté désossé. Le [paleron](https://unsplash.com/photos/a-slab-of-raw-meat-on-a-cutting-board-with-vegetables-and-a-bowl-of-sauce-ZKv9WGWMOLk) est identifié comme « top blade steak » par son photographe. Le [faux-filet](https://unsplash.com/photos/raw-meat-on-brown-wooden-table-QH8SHBARVVk) est légendé « Belted Galloway Sirloin ».

Le [dessous de palette](https://www.inac.uy/innovaportal/file/24838/1/manual-uruguayo-de-cortes-bovinos.pdf#page=115) correspond au sous-scapulaire, coupe 2265 du manuel de l’INAC de 2023. [La reproduction est autorisée avec mention de la source](https://www.inac.uy/innovaportal/file/24838/1/manual-uruguayo-de-cortes-bovinos.pdf#page=4).

## Identité de la boucherie

Le monogramme de marque existant a été redessiné en tracés vectoriels à partir d’un concept ImageGen et associé au lettrage Barlow Condensed. Ses déclinaisons servent de logo et d’icônes du site.

# Vérifications de l’exploitant avant publication

Le site **bmarket.fr** permet une demande gratuite de mise de côté, modifiable et annulable sans pénalité. Le client choisit et paie en boutique. Vérifier que ce fonctionnement, les horaires, le règlement par carte ou en espèces et la procédure de réclamation correspondent aux pratiques réelles. Un devis traiteur accepté à distance nécessite ses propres conditions.

## Compléter les informations publiques

Les valeurs `LEGAL_*` sont du texte public, lu au démarrage du conteneur puis dans les pages rendues par le serveur. Renseigner l’environnement d’exécution et recréer le conteneur. N’y mettre aucun secret. Sans coordonnées complètes, le site indique que les informations manquent. Cette indication ne satisfait pas aux obligations de publication.

| Donnée | Vérification |
| --- | --- |
| `LEGAL_HOST_NAME`, `LEGAL_HOST_ADDRESS`, `LEGAL_HOST_PHONE` | Laisser les trois champs vides pour le VPS [IONOS SARL](https://www.ionos.fr/terms-gtc/terms-imprint/) si le contrat le confirme. Si le contrat indique un autre hébergeur, renseigner les trois valeurs ensemble. Vérifier la région du VPS et séparément les autres prestataires. |
| `LEGAL_STORAGE_PROVIDERS` | Le site et PostgreSQL sont hébergés sur le VPS. S’il existe des stockages distincts (images Cloudinary, messagerie ou sauvegardes), préciser les entités contractantes et leur adresse. |
| `LEGAL_MEDIATOR_NAME`, `LEGAL_MEDIATOR_ADDRESS`, `LEGAL_MEDIATOR_URL` | Renseigner le médiateur conventionné, son adresse de saisine et son site HTTPS. Sans convention, adhérer d’abord à un [dispositif référencé](https://www.economie.gouv.fr/mediation-conso/vous-etes-un-professionnel/vos-principales-obligations-0). Reprendre ces coordonnées sur les devis, conditions et bons papier. |
| `LEGAL_QUALIFICATION` | Indiquer le titre professionnel exact après vérification du diplôme, l’État de délivrance (France) et l’organisme d’inscription le cas échéant. En attendant, seul le pays de délivrance est affiché. |
| `LEGAL_REP_ID` | Si la société relève d’une [filière REP](https://entreprendre.service-public.gouv.fr/vosdroits/F37937), notamment pour les emballages, indiquer chaque filière et son identifiant ADEME. |
| `LEGAL_DATA_TRANSFERS`, `LEGAL_DPO_CONTACT` | Préciser les transferts de données hors EEE, pays, destinataires et garanties applicables, ou l’absence de transfert après vérification. Ajouter le contact du délégué à la protection des données uniquement s’il existe. |
| `LEGAL_PUBLICATION_DIRECTOR`, `LEGAL_EDITOR` | Le directeur par défaut est Hassan Bouissa, [gérant déclaré](https://recherche-entreprises.api.gouv.fr/search?q=493898803). Actualiser en cas de changement. Ajouter le responsable de rédaction s’il est distinct. |

Vérifier [l’immatriculation](https://annuaire-entreprises.data.gouv.fr/entreprise/493898803), le téléphone et l’adresse courriel de `src/lib/site-seo.ts`. Contrôler les pages `/mentions-legales`, `/cgv` et `/politique-confidentialite` après redémarrage, en tenant compte des [mentions professionnelles](https://entreprendre.service-public.gouv.fr/vosdroits/F37351), des [stockages](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000049568614/) et de [l’activité réglementée](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006421565).

Lancer ce contrôle depuis le dépôt avec le fichier d’environnement de la version à déployer.

```sh
pnpm exec tsx --env-file=.env scripts/check-legal.ts
```

Le raccourci `pnpm check:legal` lance la même vérification. Le code de sortie 1 signale un champ principal vide ou une adresse de médiateur invalide. Ce contrôle indépendant du démarrage ne vérifie ni les justificatifs ni les obligations conditionnelles.

## Exploitation et contrôles

- **Produits.** Vérifier chaque fiche et chaque lot avant publication et à chaque changement. Contrôler dénomination, état, quantité, prix TTC à l’unité et au kilo selon le cas, composition, allergènes mis en évidence, origine et traçabilité, conservation et justificatifs des allégations. Adapter l’étiquetage à l’espèce et au conditionnement selon les [obligations des boucheries](https://entreprendre.service-public.gouv.fr/vosdroits/F39051). L’information écrite doit être disponible avant achat.
- **Réservations.** Vérifier le parcours complet avec l’équipe du magasin et les clients. Faire valider les conditions, notamment l’[encadré des garanties légales](https://www.legifrance.gouv.fr/eli/decret/2022/6/29/2022-946/jo/texte). Archiver chaque version et modifier `CGV_VERSION` dans `src/lib/legal.ts` lors d’une modification des conditions. L’API vérifie la version à l’envoi, sans conserver de preuve contractuelle.
- **Si une vente devient ferme à distance**, même payée au retrait, adapter d’abord les [conditions et le parcours de commande](https://entreprendre.service-public.gouv.fr/vosdroits/F23455), les [informations alimentaires préalables](https://eur-lex.europa.eu/eli/reg/2011/1169/oj/fra), le total, la date de remise, le bouton d’obligation de paiement, la confirmation sur support durable et l’archivage. Vérifier les exceptions à la rétractation produit par produit. Pour les contrats en ligne éligibles, prévoir formulaire et [fonctionnalité gratuite de rétractation](https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/delais-de-reflexion-ou-de-retractation-comment-sappliquent-t-ils).
- **Vie privée.** Tenir un [registre](https://www.cnil.fr/fr/passer-laction/rgpd-les-premieres-etapes), vérifier les contrats des sous-traitants, limiter les accès et traiter les demandes de droits dans les délais. Fixer et appliquer un calendrier de purge des comptes, sessions et liens expirés, paniers, réservations, courriels, journaux et sauvegardes. Le code n’automatise pas l’ensemble de ces suppressions. La [CNIL](https://www.cnil.fr/sites/default/files/atoms/files/referentiel_traitements-donnees-caractere-personnel_gestion-activites-commerciales.pdf) évoque deux ans d’inactivité pour les comptes. Séparer les archives légalement nécessaires. Vérifier les cookies en production et recueillir l’accord avant tout futur traceur non exempté.
- **Accessibilité.** Vérifier l’assujettissement selon l’activité, l’effectif et le bilan ou le chiffre d’affaires. Si les [exigences d’accessibilité des services](https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/professionnels-vos-produits-et-services-doivent-etre-conformes-la-directive-accessibilite) s’appliquent, réaliser l’évaluation et publier les informations correspondantes. Tester régulièrement au clavier, sur mobile et avec un lecteur d’écran.

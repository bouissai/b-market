# B Market · Fontaine

Boucherie, catalogue, recettes, devis et réservations. Le parcours client enregistre une **demande gratuite sans obligation d’achat**. La boutique confirme la disponibilité. Le client choisit les produits et règle en magasin après pesée. Faire valider ce fonctionnement et les [informations légales](docs/conformite.md) par l’exploitant avant publication.

## Développement

Utiliser Node.js 22, pnpm 10.34.5 et une base dédiée sous PostgreSQL 16. Le workflow remplace la référence historique du fichier Compose par l’image du commit à livrer. Pour travailler en local, utiliser une base distincte et un serveur de messagerie de test avec TLS.

```sh
corepack enable
pnpm install --frozen-lockfile
test -f .env || cp .env.example .env
openssl rand -hex 32
```

Placer la valeur générée dans `AUTH_SECRET`. Renseigner `DATABASE_URL` avec le compte de la base locale et utiliser `AUTH_URL=http://localhost:3000`. L’exemple ne contient aucun secret utilisable en production. Vérifier la destination avant toute migration.

```sh
pnpm exec prisma generate
pnpm exec prisma migrate deploy
pnpm dev
```

Ouvrir [localhost:3000](http://localhost:3000). La cible `make start` régénère le client et lance le serveur sans vider la base. **Le script historique `prisma/populate.sql` efface des tables** et contient des données de démonstration. Le réserver exclusivement à une base jetable.

## Contrôles

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm audit
pnpm build
pnpm check:legal
```

Le contrôle juridique lit `.env` et renvoie un code non nul si des informations principales manquent. Consulter [la liste des justificatifs et contrôles](docs/conformite.md) et [l’origine du visuel](docs/visuels.md). Les coordonnées publiques, les horaires et le domaine canonique sont définis dans `src/lib/site-seo.ts`.

Tester sur une base de recette l’inscription, la vérification d’adresse, le changement de mot de passe, les rôles, le panier, les remises, la réservation, son annulation et les deux formulaires de contact. Vérifier les liens du sitemap sur le domaine public après publication. Next.js 16 signale la fin prochaine du support de React 18. Le fournisseur d’authentification est Credentials. L’envoi SMTP utilise directement Nodemailer 10, version plus récente que celles déclarées par le fournisseur de courriel facultatif d’Auth.js.

## Préparer le VPS

1. Sauvegarder PostgreSQL et tester la restauration. Conserver le nom du projet Compose, le volume, les identifiants PostgreSQL existants et la référence de l’image précédente. Sur une installation neuve, choisir des identifiants compatibles avec une URL, par exemple un mot de passe aléatoire hexadécimal. Éviter de partager le compte de l’application avec d’autres services.
2. Protéger `/home/deploy/bmarket/.env` en lecture. Utiliser un secret d’authentification distinct par environnement, une origine HTTPS unique `PUBLIC_ORIGIN=https://bmarket.fr` et la même valeur pour `AUTH_URL`. Compose fixe `AUTH_URL` à partir de `PUBLIC_ORIGIN`. Retirer toute ancienne valeur contradictoire de `NEXTAUTH_URL`.
3. Tester le SMTP avec `EMAIL_SERVER_HOST`, `EMAIL_SERVER_PORT` (465 en TLS direct, STARTTLS sinon), `EMAIL_SERVER_USER`, `EMAIL_SERVER_PASSWORD`, `EMAIL_FROM` et `RECIPIENT_EMAIL` (par défaut contact@bmarket.fr). Vérifier que les administrateurs ont accès à leur boîte et que leurs adresses sont validées. Les anciennes sessions seront invalidées. Pour une adresse non vérifiée, passer par le lien d’activation ou de récupération de mot de passe.
4. Configurer les trois variables serveur `CLOUDINARY_*`. Après inventaire des autres applications, désactiver ou rendre signés les [anciens préréglages d’envoi](https://cloudinary.com/documentation/upload_presets) publics `products` et `categories`. Le nouveau formulaire d’administration envoie les images au serveur, qui valide et réencode les fichiers avant transfert.
5. Contrôler le reverse proxy et le pare-feu selon [la procédure IONOS](docs/exploitation.md). Vérifier les informations `LEGAL_*` avec les contrats et justificatifs. Recréer le conteneur après modification de son environnement.

## Livraison

Un push sur `master` déclenche le workflow GitHub Actions. Renseigner les secrets `SSH_PRIVATE_KEY`, `SERVER_IP`, `VPS_USER` et **`VPS_KNOWN_HOSTS`**. Ce dernier contient une ligne OpenSSH correspondant à `SERVER_IP`, vérifiée via une console de confiance. La vérification stricte de l’hôte est obligatoire dans le workflow.

Le Dockerfile génère Prisma, exécute les tests et construit la version autonome. GitHub Actions transfère l’image sur le VPS par SSH et vérifie son identifiant SHA-256. La livraison ne nécessite plus de jeton du registre de conteneurs. Le workflow cible une installation existante avec PostgreSQL déjà opérationnel. Il vérifie Compose, sauvegarde les données, applique les migrations, teste la version candidate sans port public puis remplace uniquement le conteneur applicatif. Contrôler ensuite les journaux, le HTTPS, le catalogue, les formulaires et l’accès administrateur. En cas d’incident, revenir à l’image sauvegardée après avoir vérifié sa compatibilité avec le schéma.

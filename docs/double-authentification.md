# Accès administrateur de B Market

## Première connexion

1. Préparez une application d’authentification qui génère des codes temporaires (TOTP). Connectez-vous sur [bmarket.fr/auth](https://bmarket.fr/auth) avec votre e-mail et votre mot de passe.
2. Saisissez le code à huit chiffres reçu par e-mail. Cette vérification protège la première association. Le code expire au bout de dix minutes.
3. Depuis votre application, scannez le QR de B Market. Sur un seul téléphone, recopiez la clé manuellement et sélectionnez un code basé sur le temps. Ni la clé ni le QR ne doivent être partagés.
4. Rangez les huit codes de secours en lieu sûr, séparément du mot de passe. Le fichier proposé au téléchargement est en texte clair. Après mise à l’abri des codes, retirez les copies non protégées.
5. Cochez la case de confirmation et saisissez le code à six chiffres de l’application. L’association doit être terminée dans les dix minutes. En cas d’expiration, recommencez avec la nouvelle clé et les nouveaux codes.

Chaque nouvelle connexion administrateur exige le mot de passe et un code de l’application. Un code ne sert qu’une fois. S’il vient d’être utilisé, attendez le suivant. Vérifiez que l’heure automatique du téléphone est activée. Par défaut, une session administrateur dure au maximum huit heures.

## Rester connecté sur un appareil personnel

Cochez « Se souvenir de moi pendant 7 jours » sous le champ du code à six chiffres, puis validez le code de votre application. Vous pourrez fermer le navigateur et revenir sur le site avec ce même navigateur pendant 7 jours à compter de la connexion. Les visites ne repoussent pas cette échéance.

Laissez la case décochée sur un appareil partagé. « Déconnexion » ferme la session sur ce navigateur. Un changement de mot de passe, de rôle ou d’application d’authentification ferme toutes les sessions. Si vous effacez les cookies, vous devrez aussi vous reconnecter.

## Téléphone perdu ou remplacé

Après le mot de passe, choisissez « Utiliser un code de secours ». Saisissez un des codes enregistrés, associez la nouvelle application et confirmez avec un code à six chiffres. Seule la validation finale remplace le facteur actif, invalide toutes les anciennes sessions et remplace les huit codes. Remplacez aussi votre copie des codes de secours.

Un lien de changement de mot de passe ne supprime pas le second facteur. En l’absence du téléphone et des codes, contactez le responsable de la boutique pour une vérification d’identité. Il n’existe pas de connexion administrateur de secours par simple e-mail.

## Exploitation

- La clé de chiffrement ADMIN_MFA_KEY est propre à chaque environnement. Utiliser une valeur aléatoire de 32 octets représentée par 64 caractères hexadécimaux. La conserver hors du dépôt et des journaux, dans la configuration privée du serveur web et les sauvegardes chiffrées. Ne jamais la recréer automatiquement. Restaurer la clé correspondant à la sauvegarde de la base. Une rotation nécessite de rechiffrer les facteurs existants avant la bascule.
- Le serveur génère le QR localement. Les codes de secours sont enregistrés sous forme d’empreintes. L’association en attente expire après dix minutes ou cinq codes incorrects. Le quota par compte de la connexion s’applique aussi à la configuration et à la récupération.
- Les changements de rôle invalident les anciennes sessions et les associations en attente. Un retrait des droits retire le facteur administrateur du compte. Le mot de passe d’attribution des droits reste distinct.
- Une fois les premiers comptes associés, ne pas rétablir une ancienne version dépourvue de la vérification du second facteur. Conserver les tables et les secrets de la version courante lors de toute reprise.

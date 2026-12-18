# Traiter une réservation au comptoir

## Autoriser un habitué à réserver

Tout le monde peut consulter le catalogue et estimer son panier. Les réservations en ligne sont désactivées par défaut, y compris pour les comptes existants.

1. Demandez au client l’adresse e-mail de son compte. Dans [Clients et comptes](https://bmarket.fr/admin/users), recherchez sa fiche et vérifiez ensemble le nom et le numéro de téléphone.
2. Si la fiche indique **Compte à activer**, le client doit d’abord valider son adresse. Pour un ancien compte, il peut utiliser **Mot de passe oublié ou compte à activer ?** sur la [page de connexion](https://bmarket.fr/auth) puis suivre le lien envoyé par e-mail.
3. Sélectionnez **Autoriser** et confirmez. Le client peut actualiser son panier pour envoyer sa demande.

**Retirer l’accès** bloque les nouvelles demandes. Les réservations déjà transmises restent consultables et le client peut toujours répondre à une rupture. Après un changement de nom, de prénom ou de numéro de téléphone, vérifiez les nouvelles coordonnées avant d’autoriser à nouveau le compte.

## Préparer et remettre les articles

1. Ouvrez [Commandes](https://bmarket.fr/admin/orders) avec le compte de la boutique. La file visible se met à jour toutes les 15 secondes et au retour dans l’onglet. Les nouvelles demandes apparaissent en tête. L’adresse contact@bmarket.fr reçoit également une alerte pour chaque demande du site.
2. Dans **À confirmer**, ouvrez le bon. Vérifiez le stock, les quantités et la demande de découpe. En cas de doute, utilisez le numéro du client avant de préparer. Une vente au kilo commence à 250 g, puis augmente par tranches de 250 g. Les pièces et les sachets restent entiers.
3. Sélectionnez **Confirmer** pour passer en préparation. Le client reçoit la confirmation par e-mail. **Imprimer le bon** permet de travailler sur papier. Les coches de préparation restent sur la page en cours et se réinitialisent en la quittant.
4. Une fois la commande complète, sélectionnez **Prête à retirer**. Un e-mail prévient le client. Au comptoir, annoncez le tarif du jour, le poids net après découpe et le total TTC avant que le client décide de l’achat. Il peut refuser sans frais. Sélectionnez **Marquer retirée** après remise et règlement.

Les quantités au kilo guident la découpe. Les prix et totaux affichés sur le site et les bons sont des estimations. Corrigez les tarifs du catalogue quand ils ne représentent plus les prix pratiqués en boutique.

## S’il manque un article

1. Sur le bon **À confirmer** ou **En préparation**, choisissez **Signaler une rupture**. Cochez uniquement les articles manquants pour ce client. Cette action laisse le catalogue et les autres réservations inchangés.
2. Vérifiez le nouveau total estimé et sélectionnez **Demander l’accord du client**. Arrêtez la préparation. La demande passe dans [Réponse client attendue](https://bmarket.fr/admin/orders?status=waiting). Le client reçoit un e-mail avec les articles manquants et un lien vers sa réservation.
3. S’il garde les articles disponibles, le bon revient dans **À confirmer**. Vérifiez la liste avant de confirmer et d’imprimer le nouveau bon. S’il refuse, la demande entière est annulée. La boutique reçoit sa réponse par e-mail.

Sans réponse, laissez la préparation en attente et appelez le client si nécessaire. Pour une autre rupture après son accord, recommencez avec les nouveaux articles manquants. S’il ne reste rien, le site demande de confirmer l’annulation de la réservation et avertit le client.

## Cas particuliers

- **Commande par téléphone**. Utilisez **Nouvelle commande**. Vérifiez l’adresse du client avant de confirmer. Une saisie par la boutique ne déclenche pas d’alerte de nouvelle réservation à la boutique.
- **Annulation**. Ouvrez le détail et confirmez l’annulation. Le client est averti. La réservation reste consultable dans **Annulées**. Une commande retirée ou annulée est clôturée.
- **Échec d’envoi**. Ouvrez [Envois à vérifier](https://bmarket.fr/admin/orders?status=issues), puis le bon concerné. Dans **E-mails de suivi**, utilisez **Relancer les envois en échec** après avoir vérifié l’adresse et la messagerie. Un message devenu inutile après un changement d’état est ignoré. Une mention « Envoyé » indique que le serveur d’envoi a accepté le message. En cas de doute, appelez le client.
- **Deux personnes sur le même bon**. Si un collègue a modifié la commande, relisez la version actualisée avant de continuer. En cas de coupure, contrôlez la file avant de refaire une saisie.

Le tableau de bord comptabilise seulement les commandes marquées comme retirées, à leur date de clôture. Les montants sont estimés à partir des réservations. Pour la comptabilité, utilisez les encaissements réels de la caisse.

## Recettes

Dans [Recettes](https://bmarket.fr/admin/recipes), recherchez un plat, un ingrédient ou un style de cuisine. Le filtre **Sans produit lié** isole les fiches à compléter après une évolution du catalogue. Le titre du plat ouvre la fiche publique. **Modifier** ouvre la saisie.

Associez un ingrédient au produit correspondant uniquement si la coupe et l’unité conviennent.

- Pour un besoin de 600 g, écrivez « 600 g » dans **Recette**. Le panier propose automatiquement 750 g et conserve les 600 g dans les instructions de cuisine.
- Pour un besoin exprimé en morceaux, par exemple quatre escalopes vendues au kilo, saisissez dans **Panier (g)** le poids estimé pour toutes les portions. Vérifiez le poids proposé avant d’enregistrer. Le client peut ensuite le modifier.
- Pour un sachet ou un produit vendu à la pièce, indiquez un nombre entier dans **Qté panier**.

Le titre court d’une étape est repris dans le mode cuisine. Le style de cuisine est facultatif. Pour publier les valeurs nutritionnelles, vérifiez leur base et confirmez dans la fiche qu’elles correspondent à une portion.

Pour un import, ouvrez **Fichiers CSV** et exportez les données existantes avant de les modifier. La colonne `cuisine` et le champ `heading` dans `steps_json` sont facultatifs. Dans `ingredients_json`, une quantité `cartQuantity` de 0.75 représente 750 g pour un produit au kilo. Le séparateur décimal JSON est le point.

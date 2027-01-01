# Traiter une réservation au comptoir

## Les poulets rôtis du jour

1. Dans [Rôtisserie](https://bmarket.fr/admin/rotisserie), sélectionnez **Ouvrir le service**. Comptez tous les poulets du jour et vérifiez le prix et l’heure du premier retrait. Le site et l’[écran vitrine](https://bmarket.fr/rotisserie/affichage) affichent le nombre disponible. La réservation en ligne reste fermée tant que vous ne cochez pas la case. Le stock repart de zéro à minuit, heure de Paris.
2. Pour un appel ou un retrait différé, choisissez **Réserver pour plus tard**, puis **Téléphone** ou **Comptoir**. Notez le nom, l’heure et la quantité. Vous pouvez ajouter un téléphone. Le disponible baisse dès l’enregistrement.
3. Pour un client de passage qui repart avec un poulet sans avoir réservé, utilisez **Vente directe**. Pour une réservation existante, utilisez **Remettre** sur sa ligne. Cette opération comptabilise le retrait sans déduire deux fois le poulet.
4. Si le client se désiste, utilisez **Annuler** uniquement si le poulet peut être remis en vente. Pour corriger une vente directe saisie en double, ouvrez **Ventes, retraits et annulations**. Pour une nouvelle cuisson, ajustez le total **cumulé** de la journée. Il doit couvrir toutes les réservations et remises.
5. Pour l’affichage en magasin, ouvrez **Écran vitrine** sur un appareil dédié sans session administrateur. Sélectionnez le bouton de plein écran. En cas de coupure, vérifiez le stock au comptoir et rapprochez les ventes avant de reprendre.

Exemple avec 14 poulets, dont deux réservés par téléphone et un vendu directement. Il reste 11 disponibles. Quand le client vient chercher les deux, il en reste toujours 11.

**Option en ligne** — Chaque jour, la boutique peut ouvrir le service aux clients autorisés avec une limite par compte. Une réservation valide est immédiatement déduite. Elle est distincte du panier et des commandes classiques. À la fin de la cuisson, sélectionnez **Cuisson terminée** pour prévenir les clients du site. La boutique doit contacter directement les clients du téléphone et du comptoir. Une fois la cuisson déclarée terminée, les nouvelles confirmations indiquent que les poulets sont prêts. Cette indication vaut pour le service du jour entier.

## Lire les statistiques du site

Ouvrez [Fréquentation](https://bmarket.fr/admin/audience) et choisissez 7, 30 ou 90 jours. Le compteur estime les visiteurs par réseau et par jour. Il ne faut pas additionner ces chiffres pour compter des personnes uniques sur le mois. Les pages du compte et de la boutique administrative ne sont pas suivies. Un visiteur qui refuse le comptage n’apparaît pas dans les totaux.

## Autoriser un habitué à réserver

Tout le monde peut consulter le catalogue et estimer son panier. Les réservations en ligne sont désactivées par défaut, y compris pour les comptes existants.

1. Demandez au client l’adresse e-mail de son compte. Dans [Clients et comptes](https://bmarket.fr/admin/users), recherchez sa fiche et vérifiez ensemble le nom et le numéro de téléphone.
2. Si la fiche indique **Compte à activer**, le client doit d’abord valider son adresse. Pour un ancien compte, il peut utiliser **Mot de passe oublié ou compte à activer ?** sur la [page de connexion](https://bmarket.fr/auth) puis suivre le lien envoyé par e-mail.
3. Sélectionnez **Autoriser** et confirmez. Le client peut actualiser son panier pour envoyer sa demande.

**Retirer l’accès** bloque les nouvelles demandes. Les réservations déjà transmises restent consultables et le client peut toujours répondre à une rupture ou à une proposition de remplacement. Après un changement de nom, de prénom ou de numéro de téléphone, vérifiez les nouvelles coordonnées avant d’autoriser à nouveau le compte.

## Préparer et remettre les articles

1. Ouvrez [Commandes](https://bmarket.fr/admin/orders) avec le compte de la boutique. La file visible se met à jour toutes les 15 secondes et au retour dans l’onglet. Les nouvelles demandes apparaissent en tête. L’adresse contact@bmarket.fr reçoit également une alerte pour chaque demande du site.
2. Dans **À confirmer**, ouvrez le bon. Vérifiez le stock, les quantités et la demande de découpe. En cas de doute, utilisez le numéro du client avant de préparer. Les découpes au kilo commencent à 250 g, puis augmentent par tranches de 250 g. Les poulets entiers, les poulets fermiers et les pintades fermières sont vendus à la pièce. Lisez la quantité directement sur la ligne du bon. Les sacs, paquets et sachets se réservent aussi par unités entières.
3. Sélectionnez **Confirmer** pour passer en préparation. Le client reçoit la confirmation par e-mail. **Imprimer le bon** permet de travailler sur papier. Les coches de préparation restent sur la page en cours et se réinitialisent en la quittant.
4. Une fois la commande complète, sélectionnez **Prête à retirer**. Un e-mail prévient le client. Au comptoir, annoncez le tarif du jour, le poids net des seuls articles au kilo et le total TTC avant que le client décide de l’achat. Il peut refuser sans frais. Sélectionnez **Marquer retirée** après remise et règlement.

Les quantités au kilo guident la découpe. Les prix et totaux affichés sur le site et les bons sont des estimations. Corrigez les tarifs du catalogue quand ils ne représentent plus les prix pratiqués en boutique.

## Proposer une autre découpe ou un autre article

1. Sur une réservation en ligne **À confirmer** ou **En préparation**, choisissez **Proposer un remplacement**. Sélectionnez l’article indisponible.
2. Pour proposer un bifteck dans un autre morceau, gardez **Autre découpe** et précisez le morceau dans **Nom proposé au client**. Vous pouvez aussi sélectionner un autre article du catalogue. Vérifiez la quantité, le prix unitaire et les totaux estimés avec et sans remplacement. Pour une volaille entière, indiquez seulement le nombre de pièces et le prix à la pièce. En passant du kilo à la pièce, vérifiez la quantité proposée, qui repart à une pièce.
3. Ajoutez si besoin un message, par exemple « Je n’ai plus de rumsteck. Est-ce qu’un bifteck dans la poire vous conviendrait ? » Choisissez **Envoyer la proposition** et suspendez la préparation. Le client reçoit les estimations par e-mail. Pour lire votre message et répondre, il ouvre la réservation depuis son compte.
4. Attendez la réponse dans [Réponse client attendue](https://bmarket.fr/admin/orders?status=waiting). La boutique reçoit un e-mail dès que le client choisit.

| Choix du client                          | Suite au comptoir                                                                                                                            |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Accepter le remplacement**             | Le bon revient dans **À confirmer** avec la nouvelle découpe ou le nouvel article.                                                           |
| **Retirer l’article et garder le reste** | Le bon revient dans **À confirmer** avec les autres articles et le total recalculé. Ce choix apparaît seulement s’il reste un autre article. |
| **Tout annuler**                         | La réservation passe dans **Annulées**. Le client reçoit une confirmation d’annulation sans frais.                                           |

Relisez le bon actualisé avant de confirmer et d’imprimer. Traitez les remplacements un par un. Sans réponse, laissez la préparation en attente et appelez le client si nécessaire.

## Signaler une rupture sans remplacement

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
- Pour un sachet ou un produit vendu à la pièce, indiquez un nombre entier dans **Qté panier**. Pour « 1 poulet de 1,5 kg », saisissez **1**. Le poids donne une indication pour la cuisine.

Le titre court d’une étape est repris dans le mode cuisine. Le style de cuisine est facultatif. Pour publier les valeurs nutritionnelles, vérifiez leur base et confirmez dans la fiche qu’elles correspondent à une portion.

Pour un import, ouvrez **Fichiers CSV** et exportez les données existantes avant de les modifier. La colonne `cuisine` et le champ `heading` dans `steps_json` sont facultatifs. Dans `ingredients_json`, une quantité `cartQuantity` de 0.75 représente 750 g pour un produit au kilo. Le séparateur décimal JSON est le point.

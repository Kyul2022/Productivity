# Achieve : backlog

Coach = celui qui suit. Membre = celui qui est suivi. Un coach par groupe : chaque coach ne voit que son groupe. Les règles détaillées (pastilles, score) sont dans EXPLICATION.md.

Aucun compte n’est précréé. Chaque coach crée lui-même son compte et son groupe. Un membre rejoint uniquement par invitation.

## Graphe de dépendances
Une flèche A --> B signifie : B a besoin de A.

```mermaid
graph TD
  US00[US00 Socle] --> US02[US02 Compte coach]
  US02 --> US01[US01 Invitation]
  US01 --> US03[US03 Proposer habitudes]
  US03 --> US04[US04 Valider habitudes]
  US04 --> US05[US05 Saisie du jour]
  US05 --> US06[US06 Envoi du bilan]
  US06 --> US07[US07 Score et série]
  US06 --> US08[US08 Tracker]
  US06 --> US13[US13 Rappels]
  US08 --> US09[US09 Alertes]
  US09 --> US10[US10 Retrait]
  US08 --> US11[US11 Rattrapage]
  US09 --> US14[US14 Relance WhatsApp]
  US07 --> US12[US12 Partage WhatsApp]
  US07 --> US15[US15 Historique]
```

## Ordre conseillé
US00, 02, 01, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15.
Une US ne commence que si celles dont elle dépend sont validées.

## Les US
| US | Dépend de | Ce qu'elle fait (écran compris) | Fini quand | Evil : doit échouer |
|---|---|---|---|---|
| US00 Socle | rien | Template, logo, police ; serveur de dev ; outils de test ; CI/CD et prod vide | La page d'accueil s'affiche sur mobile en dev et en prod ; le pipeline passe | Accéder à la base depuis Internet ; trouver un secret dans Git |
| US02 Compte coach | US00 | Le coach crée son compte (nom, téléphone, PIN) et son groupe ; connexion ; déconnexion | Un coach s'inscrit, entre et sort ; un second coach obtient un autre groupe ; les essais sont limités | Forcer le PIN ; découvrir les numéros inscrits ; réutiliser une session fermée ; lire un autre groupe ; s'inscrire avec un numéro déjà pris ; créer un membre par l'inscription coach |
| US01 Invitation | US02 | Le coach crée un lien ; le membre l'ouvre et choisit son PIN ; réinitialisation du PIN | Un nouveau membre rejoint le groupe du coach qui a invité | Réutiliser ou deviner un lien ; lien expiré ; membre qui invite ; coach qui invite dans un autre groupe |
| US03 Proposer | US01 | Le membre crée ses habitudes : domaine, type, objectif, unité, tous les jours ou jours choisis | La liste apparaît "en attente" | Script dans un nom ; objectif négatif ; créer pour un autre ; aucun jour choisi |
| US04 Valider | US03 | Le coach valide, ajuste, règle la tolérance (30 min par défaut) | Seules les habitudes validées de son groupe sont actives | Membre qui valide ou modifie par l'API ; coach qui valide un autre groupe |
| US05 Saisie | US04 | Check-list du jour : valeur, heure ou oui/non ; couleur automatique ; brouillon | La saisie reste après fermeture | Valeurs absurdes ; imposer sa couleur ; modifier un autre |
| US06 Envoi | US05 | Bouton d'envoi ; heure du serveur ; un bilan par jour | Le bilan envoyé est figé | Changer l'heure du téléphone ; envoyer deux fois ; autre jour ou membre |
| US07 Score | US06 | Score sur 100 et série | Les calculs suivent les règles | Gonfler son score ; lire celui d'un autre ou d'un autre groupe |
| US08 Tracker | US06 | Tableau des noms et pastilles de la semaine, limité au groupe | 08:59, 09:00, 00:00 donnent la bonne couleur | Lire les habitudes d'un autre ; voir un autre groupe |
| US09 Alertes | US08 | Le coach voit les membres de son groupe à un rouge | Une alerte par membre et par semaine | Membre qui lit ou efface les alertes ; coach qui lit un autre groupe |
| US10 Retrait | US09 | Proposition au deuxième rouge ; confirmation par le coach du groupe | Le membre retiré n'a plus accès | Retirer sans être coach ; garder l'accès ; retirer un membre d'un autre groupe |
| US11 Rattrapage | US08 | Remplir un bilan manqué dans le délai | Marqué "rattrapé", pastille rouge | Repasser au vert ; rattraper hors délai |
| US12 Partage | US07 | Texte du bilan vers WhatsApp | Format actuel respecté | Divulguer les données d'un autre |
| US13 Rappels | US06 | Activation guidée ; rappels à 21h et 8h si le bilan manque | Reçu sur un vrai téléphone (HTTPS requis) | S'abonner aux rappels d'un autre ; envois en masse |
| US14 Relance | US09 | Message pré-rédigé du coach au membre de son groupe | WhatsApp s'ouvre avec le texte | Membre qui obtient le numéro d'un autre ; coach qui relance un autre groupe |
| US15 Historique | US07 | Vues semaine et mois | Données exactes et lisibles sur mobile | Changer un identifiant pour lire un autre ou un autre groupe |

Hors V1 : messagerie intégrée, paiement. Le cloisonnement par groupe s'applique dès la V1. Plusieurs coachs peuvent créer chacun leur compte et leur groupe.

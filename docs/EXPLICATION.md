# Achieve : explication du projet

## Le but
Un coach accompagne un groupe. Un coach par groupe : chaque coach ne voit que son groupe. Chaque membre a une check-list d'habitudes et envoie un bilan par jour. L'application remplace le suivi manuel ; WhatsApp reste le lieu d'échange.

## Parcours
1. Le coach crée son compte et son groupe.
2. Le coach invite le membre.
3. Le membre propose ses habitudes, le coach les valide.
4. Chaque jour, le membre saisit ce qu'il a fait et envoie son bilan.
5. L'application calcule le score, la série et la pastille.
6. Le coach suit le groupe et décide des retraits.

## Pastilles (heure du Cameroun, Africa/Douala)
Pour le bilan du jour J :
| Envoi | Pastille |
|---|---|
| Avant J+1 à 9h00 | 🟢 à temps |
| De J+1 à 9h00 jusqu'à minuit | 🟠 en retard |
| À partir de J+2 à 0h00, ou jamais | 🔴 manqué |

## Retrait
Deux rouges dans la même semaine : l'application propose le retrait, le coach confirme. Les compteurs repartent à zéro chaque semaine.

## Rattrapage
Un bilan manqué peut être rempli jusqu'à la fin de sa semaine. La pastille reste rouge.

## Saisie et score
| Type | Vert | Orange | Rouge | Points |
|---|---|---|---|---|
| Quantité | objectif atteint | plus que zéro | zéro | fait / objectif, maximum 1 |
| Heure | à l'heure | dans la tolérance | au-delà | 1 / 0,5 / 0 |
| Oui/non | oui | sans objet | non | 1 / 0 |

Score = somme des points / nombre d'habitudes x 100, arrondi.
Série = jours consécutifs avec un bilan envoyé à temps.

## Confidentialité
Un membre voit des autres membres de son groupe leur nom et leurs pastilles. Objectifs, saisies et score sont réservés au membre et à son coach. Un coach ne voit rien d'un autre groupe.

## Hypothèses à confirmer
- Semaine du lundi au dimanche.
- Bilans de samedi et dimanche : ils deviennent rouges après la fin de leur semaine, donc rattrapables jusqu'au dimanche suivant. Ils comptent dans la semaine du jour concerné.
- (Validé) Heures : tolérance réglée par le coach pour chaque habitude, 30 minutes par défaut.
- Rappels à 21h (jour J) et à 8h (J+1).
- Inscription et connexion par téléphone et PIN (pas de coût SMS). Chaque coach crée son compte ; aucun compte n'est précréé.
- Hébergement sur VPS.

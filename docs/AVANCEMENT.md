# Achieve : avancement

## État
US00 Socle : validée le 26 décembre 2026.
US02 Compte coach : validée le 26 décembre 2026.
US01 Invitation : validée le 26 décembre 2026.
US03 Proposer des habitudes : validée le 26 décembre 2026.
US04 Valider les habitudes : validée le 26 décembre 2026.
US05 Saisie du jour : validée le 26 décembre 2026.
US06 Envoi du bilan : validée le 26 décembre 2026.
US07 Score et série : validée le 26 décembre 2026.
US08 Tracker : validée le 26 décembre 2026.

## US00
- Branche : `us/US00`
- Socle PWA + API, logo, police Plus Jakarta Sans, serveur de dev sur `127.0.0.1:8080`
- Batterie US00 : unitaires, intégration, E2E Android/iPhone, evil — réussie

## US02
- Branche : `us/US02`
- Chaque coach crée son compte et son groupe. Aucun compte précréé.
- Connexion, déconnexion, erreurs sous les champs, refus serveur des saisies hors règles.
- Batterie US00 + US02 : réussie

## US01
- Branche : `us/US01`
- Le coach crée un lien d’invitation. Le membre l’ouvre, choisit nom, téléphone et PIN, et rejoint le groupe.
- Réinitialisation du PIN par le coach : les sessions ouvertes avant le changement sont fermées.
- Batterie US00 + US02 + US01 : réussie

## US03
- Branche : `us/US03`
- Le membre propose ses habitudes : domaine, type, objectif, unité, tous les jours ou jours choisis.
- La liste apparaît « en attente ». La déconnexion est dans Profil, ouvert par la barre du bas.
- Batterie US00 + US02 + US01 + US03 : réussie

## US04
- Branche : `us/US04`
- Le coach valide, ajuste et refuse les habitudes de son groupe. Tolérance d’heure : 30 minutes par défaut.
- Accueil coach : nombre de suivis et d’habitudes en attente. Groupe, fiche d’un suivi, invitation par bouton flottant.
- Le membre voit ses habitudes par Validées, En attente et Rejetées, et peut supprimer une habitude rejetée.
- Batterie US00 + US02 + US01 + US03 + US04 : réussie

## US05
- Branche : `us/US05`
- Le membre saisit la check-list du jour : quantité, heure ou oui/non. La couleur est calculée par le serveur. Le brouillon reste jusqu’à minuit, heure de Douala.
- Batterie US00 + US02 + US01 + US03 + US04 + US05 : réussie

## US06
- Branche : `us/US06`
- Le membre envoie le bilan du jour. L’heure vient du serveur. Un seul bilan par jour. Après envoi, la check-list est figée.
- Batterie US00 + US02 + US01 + US03 + US04 + US05 + US06 : réussie

## US07
- Branche : `us/US07`
- Après l’envoi, le membre voit le score sur 100 et la série. Le membre et son coach voient le bilan en détail : habitudes, saisies, couleurs.
- Un membre ne voit pas le détail d’un autre. Un coach ne voit que son groupe.
- Sur la fiche d’un suivi, l’onglet choisi (Toutes, En attente, Bilan, Compte) reste en place.
- Batterie US00 + US02 + US01 + US03 + US04 + US05 + US06 + US07 : réussie

## US08
- Branche : `us/US08`
- Le coach voit le tableau des noms et pastilles de la semaine, limité à son groupe. Navigation jusqu’à la semaine de création du groupe.
- Dans l’onglet Bilan, les 7 jours de la semaine affichent la pastille et ouvrent le détail du jour.
- Un membre n’a pas accès au tableau récap, ni par l’écran, ni par l’API.
- Batterie US00 + US02 + US01 + US03 + US04 + US05 + US06 + US07 + US08 : réussie

## Notes
- Un coach par groupe, isolation dès la V1
- Plusieurs coachs possibles, chacun crée son compte
- PIN oublié du coach : absent pour l’instant. Proposition acceptée le 26 décembre 2026, pas encore dans le backlog ni développée : code de récupération pour le coach. Pour le membre, le lien créé par le coach est livré dans US01.
- Prod et pipeline : après fusion sur `main`
- Prochaine US : US09 Alertes, après accord

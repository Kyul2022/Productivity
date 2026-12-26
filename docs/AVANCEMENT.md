# Achieve : avancement

## État
US00 Socle : validée le 26 décembre 2026.
US02 Compte coach : validée le 26 décembre 2026.
US01 Invitation : validée le 26 décembre 2026.
US03 Proposer des habitudes : validée le 26 décembre 2026.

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

## Notes
- Un coach par groupe, isolation dès la V1
- Plusieurs coachs possibles, chacun crée son compte
- PIN oublié du coach : absent pour l’instant. Proposition acceptée le 26 décembre 2026, pas encore dans le backlog ni développée : code de récupération pour le coach. Pour le membre, le lien créé par le coach est livré dans US01.
- Prod et pipeline : après fusion sur `main`
- Prochaine US : US04 Valider les habitudes, après accord

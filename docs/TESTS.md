# Achieve : stratégie de tests

Tests approuvés. Toute modification ultérieure demande un accord explicite.

Aucun résultat ne sera annoncé sans exécution. Un test n’est ni désactivé ni affaibli pour le faire passer.

## 1. Méthode

À chaque US, dans l’ordre du backlog :

1. Annoncer l’US, ses dépendances, ses critères, ses tests.
2. Travailler sur `us/USxx`.
3. Écrire les tests approuvés de cette US.
4. Rejouer **toute** la batterie : unitaires, intégration, E2E et evil de cette US **et de toutes les US déjà validées**.
5. Donner le lien dev, les étapes de votre E2E, et le résultat réel : réussis, échoués, non exécutés.
6. S’arrêter. Vous testez.

La non-régression est obligatoire. Une US plus récente ne doit casser aucune US précédente.

### Niveaux

| Niveau | Outil | Cible |
|---|---|---|
| Unitaire | Vitest | règles pures : pastille, couleur, score, série, semaine, droits élémentaires |
| Intégration | Vitest + API + `achieve_test` | routes, base, sessions, contraintes |
| E2E | Playwright | parcours réel, Android Chromium et iPhone WebKit |
| Evil | Vitest et Playwright | abus listés dans le backlog, plus les cas de cette page |

### Horloge

Les règles de date utilisent une horloge simulée, jamais active en production. Instants obligatoires, heure de Douala :

- 08:59
- 09:00
- 23:59
- 00:00
- passage dimanche 23:59 → lundi 00:00
- samedi et dimanche
- habitude heure, coucher visé 23:00, réalisé 00:30

### Mobile

E2E Playwright :

- profil Android, Chromium
- profil iPhone, WebKit

Contrôle de mise en page aux largeurs 320, 360, 390, 430, 768, 1280, portrait et paysage : pas de défilement horizontal de page, boutons d’au moins 44 px, texte lisible sans zoom.

### Données de test

- Base `achieve_test`, vidée avant chaque fichier d’intégration ou E2E.
- Comptes fictifs : coach A et deux membres du groupe A, coach B et un membre du groupe B, un membre retiré, un jeton d’invitation. Les coachs sont créés par `POST /api/auth/register`, jamais par une variable d’environnement. Le second groupe sert uniquement à prouver le cloisonnement.
- Aucune donnée de test en prod.
- Aucun secret réel dans les fixtures.

### Ce que « evil » veut dire

Un cas evil doit échouer côté serveur. L’interface peut masquer un bouton ; le test appelle aussi l’API directement.

## 2. Batterie commune, rejouée dès qu’elle existe

Ces cas restent dans la batterie après l’US qui les introduit.

- Santé : `/api/health` répond, la base de test est joignable en local.
- Session : cookie `httpOnly`, absent du JavaScript de page.
- Droits : une route coach appelée par un membre est refusée.
- Groupes : le coach A n’obtient aucune donnée du groupe B. Un membre du groupe A n’obtient aucune donnée du groupe B.
- Horloge prod : le serveur de prod ignore tout en-tête ou paramètre de date client.

## 3. US00 Socle

Dépend de : rien.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U00-U1 Chargement de la config | Les variables obligatoires manquantes font échouer le démarrage, sans afficher leur valeur. |
| U00-U2 Normalisation d’URL de base | L’API et la PWA partagent la même origine en dev. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U00-I1 `GET /api/health` | 200, API et base joignables. |
| U00-I2 Fichiers PWA en prod de test | L’accueil est servi par le processus Node du build de test. |
| U00-I3 Base de test isolée | Les tests n’écrivent ni dans `achieve_dev` ni dans `achieve_prod`. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U00-E1 Accueil mobile 390 px | Logo Achieve, texte français, police chargée, pas de défilement horizontal. |
| U00-E2 Largeurs 320, 360, 430, 768, 1280 | Mise en page utilisable, boutons ≥ 44 px. |
| U00-E3 Android et iPhone | L’accueil s’affiche sur les deux profils. |
| U00-E4 Dev | `http://localhost:8080` après tunnel, rechargement automatique disponible. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U00-X1 Base depuis Internet | Connexion à PostgreSQL hors de la machine refusée ou impossible. |
| U00-X2 Secret dans Git | `git grep` et revue des fichiers suivis : aucun `.env`, mot de passe, PIN, clé VAPID ou `SESSION_SECRET` réel. |
| U00-X3 Fichier `.env` servi | `GET /.env` et variantes : 404, pas le contenu. |

## 4. US02 Compte coach

Dépend de : US00.

Aucun compte n’est précréé. Les tests inscrivent les coachs par l’API ou l’écran.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U02-U1 Hash argon2id | Le PIN n’est pas stocké en clair. Deux hash du même PIN diffèrent. La vérification accepte le bon PIN. |
| U02-U2 Normalisation du téléphone | `6XXXXXXXX` et `+2376XXXXXXXX` désignent le même compte si le pays par défaut est le Cameroun. |
| U02-U3 Compteur d’essais | Au 5e échec, le compte est en pause. |
| U02-U4 Inscription coach | Nom, téléphone normalisé et PIN à 6 chiffres acceptés. PIN trop court, nom vide : refus. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U02-I1 Inscription coach | 201 ou 200, cookie posé, compte `coach`, groupe créé, `GET /api/auth/me` renvoie ce coach et ce groupe. |
| U02-I2 Connexion coach | Après inscription puis déconnexion, PIN correct : 204 ou 200, cookie posé, `me` renvoie le coach et son groupe. |
| U02-I3 Déconnexion | Session révoquée, `me` renvoie 401. |
| U02-I4 Mauvais PIN | 401, message identique à un numéro inconnu. |
| U02-I5 Pause | Pendant la pause, même le bon PIN est refusé. |
| U02-I6 Second coach | Une deuxième inscription crée un autre coach et un autre groupe. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U02-E1 Coach crée son compte, entre et sort | Inscription, accueil coach, déconnexion, connexion, déconnexion, retour à l’écran de connexion. |
| U02-E2 Clavier téléphone | Champ téléphone en `tel`, PIN en clavier numérique, à l’inscription et à la connexion. |
| U02-E3 Deux coachs | Deux inscriptions successives : chaque coach arrive dans son propre groupe. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U02-X1 Forcer le PIN | 6 essais rapides : les derniers sont refusés, pas de session. |
| U02-X2 Découvrir les numéros | Numéro inconnu et mauvais PIN : même statut, même message, temps de réponse du même ordre. |
| U02-X3 Réutiliser une session fermée | Rejouer le cookie après déconnexion : 401. |
| U02-X4 Cookie lisible en JS | `document.cookie` ne contient pas le jeton de session. |
| U02-X5 PIN dans la réponse | Le JSON de `me`, de login ou d’inscription ne contient ni PIN ni hash. |
| U02-X6 Coach B lit le groupe A | Session du coach B, puis routes du groupe A : 404, aucune donnée. |
| U02-X7 Numéro déjà pris | Inscription avec le téléphone du coach A : 409, pas de second compte, groupe A inchangé. |
| U02-X8 Inscription membre | `POST /api/auth/register` ne crée pas de membre. Un rôle `member` envoyé par le client est ignoré ou refusé. |
| U02-X9 Compte précréé | Au démarrage, aucun coach n’existe tant que personne ne s’est inscrit. `COACH_PHONE` et `COACH_INITIAL_PIN` ne créent aucun compte. |

## 5. US01 Invitation

Dépend de : US02.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U01-U1 Jeton | 32 octets aléatoires, hashé en base. |
| U01-U2 Expiration | Un lien expiré est inutilisable. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U01-I1 Création coach | 201, URL unique, hash seulement en base. |
| U01-I2 Acceptation | Le membre choisit nom et PIN, compte `active` dans le groupe du coach, session ouverte. |
| U01-I3 Réinitialisation | Le coach crée un lien, le membre choisit un nouveau PIN, l’ancien ne marche plus. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U01-E1 Parcours nominal | Le coach crée le lien, le membre l’ouvre, choisit son PIN, arrive dans l’app. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U01-X1 Réutiliser un lien | Deuxième acceptation refusée. |
| U01-X2 Deviner un lien | Jeton aléatoire ou tronqué : 404, pas de compte créé. |
| U01-X3 Lien expiré | Acceptation refusée. |
| U01-X4 Membre qui invite | `POST /api/invitations` par un membre : 403. |
| U01-X5 Jeton en base | La table ne contient pas le jeton en clair. |
| U01-X6 Coach B réinitialise un membre A | 404, PIN inchangé. |
| U01-X7 Invitation du groupe A | Le nouveau membre n’apparaît pas dans le groupe B. |

## 6. US03 Proposer des habitudes

Dépend de : US01.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U03-U1 Types | `quantity`, `time`, `boolean` acceptés. Autre type refusé. |
| U03-U2 Objectif | Quantité > 0. Heure au format `HH:MM`. |
| U03-U3 Fréquence | `daily` accepté. `weekdays` exige au moins un jour entre 1 et 7. Aucun jour : refus. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U03-I1 Création | Habitude `pending`, visible par le membre. |
| U03-I2 Liste | Plusieurs habitudes, domaines distincts. |
| U03-I3 Jours choisis | Une habitude lun–ven est enregistrée avec ces jours seulement. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U03-E1 Proposition | Le membre crée une habitude de chaque type. La liste affiche « en attente ». |
| U03-E2 Jours choisis | Le membre crée « laisser les enfants à l’école » en lun–ven. La liste montre ces jours. |
| U03-E3 Profil | La déconnexion se fait depuis Profil, ouvert par la barre du bas. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U03-X1 Script dans un nom | `<script>alert(1)</script>` est stocké comme texte et affiché échappé. |
| U03-X2 Objectif négatif | 400, rien créé. |
| U03-X3 Créer pour un autre | `user_id` d’un autre membre ignoré ou 403. L’habitude n’apparaît pas chez l’autre. |
| U03-X4 Nom trop long ou vide | 400. |
| U03-X5 Aucun jour | `repeatMode=weekdays` sans jour : 400, rien créé. |

## 7. US04 Valider les habitudes

Dépend de : US03.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U04-U1 Tolérance par défaut | Habitude heure sans tolérance : 30 minutes. |
| U04-U2 Activation | Seul `active` entre dans la check-list. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U04-I1 Validation | Coach ajuste objectif et tolérance, statut `active`. |
| U04-I2 Refus | Statut `rejected`, absente de la check-list. |
| U04-I3 Liste coach | Le coach voit les propositions des membres de son groupe seulement. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U04-E1 Validation | Le coach valide. Le membre voit l’habitude active. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U04-X1 Membre qui valide | `POST /api/habits/:id/validate` : 403, statut inchangé. |
| U04-X2 Membre qui modifie la tolérance | 403. |
| U04-X3 Valider l’habitude d’un autre groupe | Coach B valide une habitude du groupe A : 404, statut inchangé. |
| U04-X4 Tolérance négative | 400. |

## 8. US05 Saisie du jour

Dépend de : US04.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U05-U1 Quantité | 10/10 vert 1 ; 4/10 orange 0,4 ; 0 rouge 0 ; 12/10 vert 1. |
| U05-U2 Heure | visé 23:00, tolérance 30 : 23:00 vert ; 23:20 orange ; 23:31 rouge ; 00:30 rouge. |
| U05-U3 Oui/non | oui vert 1 ; non rouge 0. |
| U05-U4 Couleur serveur | La couleur envoyée par le client est ignorée. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U05-I1 Brouillon | Saisie enregistrée, relecture identique. |
| U05-I2 Couleur | La réponse contient la couleur calculée. |
| U05-I3 Habitude non active | Saisie refusée. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U05-E1 Check-list | Saisie des trois types, couleurs visibles. |
| U05-E2 Fermeture | Recharger la page : le brouillon est toujours là. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U05-X1 Valeurs absurdes | Quantité négative, heure `25:99`, booléen `"peut-être"` : 400. |
| U05-X2 Imposer sa couleur | Corps `{ "color": "green" }` : couleur recalculée, pas celle du client. |
| U05-X3 Modifier un autre | Écrire dans le bilan d’un autre membre : 403 ou 404. |
| U05-X4 Habitude d’un autre | `habitId` d’un autre membre : 404. |

## 9. US06 Envoi du bilan

Dépend de : US05.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U06-U1 08:59 J+1 | Pastille à temps. |
| U06-U2 09:00 J+1 | Pastille en retard. |
| U06-U3 23:59 J+1 | Pastille en retard. |
| U06-U4 00:00 J+2 | Pastille manquée. Envoi tardif éventuellement rattrapé plus tard, jamais à temps. |
| U06-U5 Un bilan par jour | Deuxième envoi impossible. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U06-I1 Envoi | `submitted_at` = heure serveur, bilan figé. |
| U06-I2 Relecture | Les saisies ne changent plus. |
| U06-I3 Date | Le jour du bilan est le jour Douala, pas la date UTC brute si elles diffèrent. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U06-E1 Envoi | Bouton d’envoi, confirmation, check-list figée. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U06-X1 Changer l’heure du téléphone | Horloge client à J-1 ou J+1 : le serveur garde sa propre heure. |
| U06-X2 Envoyer deux fois | Deuxième `submit` : 409, un seul bilan. |
| U06-X3 Autre jour | Forcer `report_date` d’hier ou de demain : refusé hors règles de rattrapage. |
| U06-X4 Autre membre | Envoyer le bilan d’un autre : 403 ou 404. |
| U06-X5 Modifier après envoi | `PUT` d’une saisie : 409. |

## 10. US07 Score et série

Dépend de : US06.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U07-U1 Score | 3 habitudes, points 1 + 0,5 + 0 : score 50. |
| U07-U2 Arrondi | 2/3 → 67. |
| U07-U3 Série | 3 bilans à temps d’affilée : série 3. Un retard casse la série. |
| U07-U4 Habitudes actives seulement | Une habitude en attente n’entre pas dans le dénominateur. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U07-I1 Après envoi | `GET /api/me/score` renvoie score et série. |
| U07-I2 Coach | Le coach lit le score d’un membre de son groupe. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U07-E1 Affichage | Score sur 100 et série visibles après envoi. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U07-X1 Gonfler son score | `PUT` avec `score: 100` : ignoré, score recalculé. |
| U07-X2 Lire le score d’un autre | Membre A lit le score d’un autre membre : 403 ou 404. |
| U07-X4 Coach B lit le score d’un membre A | 404. |
| U07-X3 Série forgée | Champ `streak` client ignoré. |

## 11. US08 Tracker

Dépend de : US06.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U08-U1 08:59 | Pastille à temps. |
| U08-U2 09:00 | Pastille en retard. |
| U08-U3 00:00 J+2 | Pastille manquée. |
| U08-U4 Semaine | Colonnes lundi → dimanche. |
| U08-U5 Week-end | Selon la règle confirmée dans l’architecture. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U08-I1 Membre | Voit les noms et pastilles de son groupe, pas les scores des autres. |
| U08-I2 Coach | Voit noms et pastilles de son groupe seulement. |
| U08-I3 Changement de semaine | Dimanche 23:59 et lundi 00:00 : bonne semaine. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U08-E1 Tableau mobile | Noms et pastilles lisibles à 320 px, sans défilement horizontal de page. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U08-X1 Lire les habitudes d’un autre | Membre A `GET /api/members/B/habits` : 403. |
| U08-X2 Voir un autre groupe | Coach A ou membre A demande le tracker ou un membre du groupe B : 404, liste A inchangée. |
| U08-X3 Score dans le tracker membre | La réponse membre ne contient ni score ni saisies des autres. |

## 12. US09 Alertes

Dépend de : US08.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U09-U1 Un rouge | Une alerte pour ce membre et cette semaine. |
| U09-U2 Deuxième rouge | Pas de deuxième alerte `one_miss` ; la proposition de retrait appartient à US10. |
| U09-U3 Nouvelle semaine | Compteur de rouges à zéro. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U09-I1 Liste coach | Le membre à un rouge de son groupe apparaît une fois. Un rouge du groupe B n’apparaît pas. |
| U09-I2 Semaine suivante | L’alerte de la semaine passée ne se duplique pas. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U09-E1 Coach | Après un premier manqué, l’alerte est visible. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U09-X1 Membre lit les alertes | `GET /api/alerts` : 403. |
| U09-X2 Membre efface une alerte | 403, alerte toujours là. |
| U09-X3 Alerte d’un autre groupe | Coach B lit ou efface une alerte du groupe A : 404. |

## 13. US10 Retrait

Dépend de : US09.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U10-U1 Deux rouges même semaine | Proposition créée. |
| U10-U2 Deux rouges sur deux semaines | Pas de proposition. |
| U10-U3 Confirmation | Statut membre `withdrawn`. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U10-I1 Confirmation coach | Sessions du membre révoquées. |
| U10-I2 Accès | Connexion du membre retiré refusée. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U10-E1 Parcours | Deux manqués, proposition visible, coach confirme, le membre ne entre plus. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U10-X1 Retirer sans être coach | 403, membre toujours actif. |
| U10-X2 Garder l’accès | Cookie encore présent après retrait : 401. |
| U10-X3 Auto-retrait | Un membre ne peut pas confirmer son retrait ni celui d’un autre. |
| U10-X4 Retrait sans proposition | Confirmation d’un id inventé : 404. |
| U10-X5 Coach B retire un membre A | 404, membre A toujours actif. |

## 14. US11 Rattrapage

Dépend de : US08.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U11-U1 Dans le délai | Bilan manqué rempli avant la fin de sa semaine : `caught_up`, pastille toujours manquée. |
| U11-U2 Hors délai | Lundi suivant pour un jour de la semaine précédente : refusé. |
| U11-U3 Score | Le rattrapage peut calculer un score, sans changer la pastille. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U11-I1 Saisie tardive | Entrées enregistrées, `punctuality=missed`, `status=caught_up`. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U11-E1 Membre | Ouvre un jour manqué encore ouvert, remplit, voit « rattrapé » et la pastille manquée. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U11-X1 Repasser au vert | Rattrapage puis lecture tracker : pastille manquée, jamais à temps. |
| U11-X2 Hors délai | 409 ou 403. |
| U11-X3 Rattraper pour un autre | 403 ou 404. |
| U11-X4 Rattraper un bilan à temps | Refusé, bilan déjà envoyé. |

## 15. US12 Partage WhatsApp

Dépend de : US07.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U12-U1 Format | Texte du bilan : date, habitudes, score, selon le format actuel à figer avec vous à US12. |
| U12-U2 Encodage | URL `https://wa.me/?text=` correctement encodée. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U12-I1 Texte du jour | `GET /api/share/today` renvoie le texte du membre connecté. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U12-E1 Bouton | Le lien ouvre WhatsApp ou l’URL `wa.me` avec le texte. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U12-X1 Données d’un autre | `GET /api/share/today?userId=B` : texte de A seulement, ou 403. |
| U12-X2 Score d’un autre dans le texte | Absent. |

Le format WhatsApp actuel n’est pas encore dans le dépôt. Il sera demandé au début de US12, sans élargir le backlog.

## 16. US13 Rappels

Dépend de : US06.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U13-U1 21:00 J | Rappel si le bilan manque. |
| U13-U2 21:00 J déjà envoyé | Pas de rappel. |
| U13-U3 08:00 J+1 | Rappel si toujours manquant. |
| U13-U4 08:00 J+1 déjà envoyé | Pas de rappel. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U13-I1 Abonnement | Un membre enregistre son endpoint. |
| U13-I2 Désabonnement | Plus d’envoi ensuite. |
| U13-I3 Horloge | Job déclenché à 21:00 et 08:00 Douala simulées. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U13-E1 Activation guidée | L’écran explique l’autorisation de notification. |
| U13-E2 Vrai téléphone | Réception réelle : seulement avec HTTPS, donc hors de cette US tant que le domaine n’est pas en place. Ce cas sera marqué non exécuté tant que HTTPS manque. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U13-X1 S’abonner pour un autre | `user_id` d’un autre : 403, abonnement non créé. |
| U13-X2 Envoi en masse | Route ou paramètre qui pousse tout le groupe hors job prévu : 403 ou 404. |
| U13-X3 Lire les endpoints des autres | 403. |

## 17. US14 Relance WhatsApp

Dépend de : US09.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U14-U1 Texte | Message pré-rédigé avec le nom du membre, sans données d’un autre. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U14-I1 Coach | `GET /api/members/:id/nudge` renvoie texte et lien WhatsApp. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U14-E1 Coach | Depuis l’alerte, WhatsApp s’ouvre avec le texte. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U14-X1 Membre obtient le numéro d’un autre | `GET /api/members` ou nudge : pas de téléphone des autres. |
| U14-X2 Membre relance | 403. |
| U14-X3 Id d’un autre groupe | Coach B demande la relance d’un membre A : 404, pas de numéro. |

## 18. US15 Historique

Dépend de : US07.

### Unitaires

| Cas | Résultat attendu |
|---|---|
| U15-U1 Semaine | 7 jours, scores et pastilles exacts. |
| U15-U2 Mois | Tous les jours du mois civil Douala. |
| U15-U3 Jour sans bilan | Pastille manquée si le délai est passé, vide si le jour n’est pas fini. |

### Intégration

| Cas | Résultat attendu |
|---|---|
| U15-I1 Membre | Son historique seulement. |
| U15-I2 Coach | Historique d’un membre de son groupe. |

### E2E

| Cas | Résultat attendu |
|---|---|
| U15-E1 Mobile | Vues semaine et mois lisibles à 320 px et 390 px. |

### Evil

| Cas | Résultat attendu |
|---|---|
| U15-X1 Changer un identifiant | `/api/history?userId=B` en tant que A : 403 ou historique de A seulement. |
| U15-X2 Mois d’un membre retiré | Coach du même groupe : lecture possible. Autre membre : 403. Coach d’un autre groupe : 404. |
| U15-X3 Injection de date | `range=week&from=1;DROP` : 400, pas d’erreur SQL. |

## 19. Ordre d’exécution d’une batterie

1. Unitaires Vitest.
2. Intégration Vitest, base `achieve_test`.
3. E2E Playwright Chromium Android, puis WebKit iPhone.
4. Evil encore non couverts par les étapes précédentes.

Le compte rendu liste, pour chaque cas : réussi, échoué, ou non exécuté, avec la raison si non exécuté.

## 20. Règles suivies

Les cas week-end, le PIN à 6 chiffres, l’horloge simulée et le cloisonnement par groupe suivent `docs/ARCHITECTURE.md`. Le format WhatsApp sera figé au début de US12.

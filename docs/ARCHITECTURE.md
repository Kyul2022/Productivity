# Achieve : architecture

Architecture approuvée. Toute modification ultérieure demande un accord explicite.

Les hypothèses de `docs/EXPLICATION.md` sont reprises ici comme règles.

## 1. Vue d’ensemble

Achieve est une PWA mobile d’abord. Un coach suit un groupe. Chaque coach a son groupe et ne voit rien des autres groupes. Chaque membre a des habitudes, saisit sa journée et envoie un bilan. WhatsApp reste le canal d’échange.

Règle de groupe, dès la V1 :
- un groupe a exactement un coach ;
- un coach appartient à un seul groupe ;
- un membre appartient à un seul groupe ;
- le coach voit uniquement les membres de son groupe ;
- un membre voit uniquement les noms et pastilles de son groupe.

Aucun compte n’est précréé, ni en dev, ni en test, ni en prod. Chaque coach crée son compte : nom, téléphone, PIN. Cette inscription crée aussi son groupe. Plusieurs coachs peuvent s’inscrire ; chacun ne voit que son groupe. Un membre ne s’inscrit pas seul : il rejoint par invitation.

En production, un seul processus Node sert l’API et les fichiers de la PWA. PostgreSQL écoute uniquement en local. Le navigateur ne parle jamais à la base.

```mermaid
flowchart LR
  Phone[Téléphone PWA] -->|HTTPS ou tunnel SSH| Node[API Fastify]
  Node --> PG[(PostgreSQL local)]
  Node --> Static[Fichiers PWA]
  Node --> Push[Web Push]
  Coach[Coach] --> Phone
  Membre[Membre] --> Phone
```

## 2. Pile technique

| Couche | Choix |
|---|---|
| Interface | React, Vite, TypeScript, Tailwind CSS, React Router |
| PWA | `vite-plugin-pwa` |
| API | Node.js, Fastify |
| Base | PostgreSQL, déjà géré hors de ce projet, connexion `127.0.0.1:5432` |
| Auth | Téléphone + PIN, session cookie |
| Hash PIN | argon2id |
| Tests | Vitest, Playwright |
| Police | Plus Jakarta Sans, auto-hébergée (licence OFL) |
| Logo | fichiers de `brand/` |

Node et npm seront installés dans `/home/kamdem` via nvm, sans `sudo`. Aucune commande Docker.

### Template d’interface

Point de départ proposé : [HabitFlow](https://github.com/Kizza00232Jera/habitflow), PWA mobile de suivi d’habitudes, licence MIT, React + Vite + Tailwind.

On reprend la coquille visuelle (navigation, cartes, cibles tactiles, PWA). On ne reprend ni le stockage local comme source de vérité, ni les règles métier. Le crédit ira dans `CREDITS.md` dès US00.

Si ce template ne convient pas à l’usage, un autre template MIT ou Apache 2.0 sera proposé avant US00.

## 3. Composants

```mermaid
flowchart TB
  subgraph web [web]
    UI[Écrans React]
    SW[Service worker]
  end
  subgraph api [api]
    HTTP[Routes Fastify]
    Auth[Sessions et droits]
    Rules[Règles pastille score série]
    Jobs[Rappels planifiés]
  end
  UI --> HTTP
  SW --> HTTP
  HTTP --> Auth
  HTTP --> Rules
  Jobs --> Rules
  Auth --> DB[(PostgreSQL)]
  Rules --> DB
  Jobs --> Push[Web Push]
```

| Dossier | Rôle |
|---|---|
| `web/` | PWA |
| `api/` | API, règles, service des fichiers en prod |
| `docs/` | Spécifications |
| `brand/` | Logo et icônes |
| `e2e/` | Scénarios Playwright |

L’interface est en français. Le code est en anglais.

## 4. Environnements

Trois bases séparées, trois fichiers d’environnement hors Git.

| Env | Base | Écoute | Fichier | Notes |
|---|---|---|---|---|
| Dev | `achieve_dev` | `127.0.0.1:8080` | `.env.dev` | Vite + API en watch. Pas de build de production pendant une US. |
| Test | `achieve_test` | processus de test | `.env.test` | Base vidée par les tests automatiques. |
| Prod | `achieve_prod` | `127.0.0.1:8081` tant qu’il n’y a pas de domaine | `.env.prod` | Uniquement des US validées. Jamais de données de test. |

Accès au dev : `ssh -L 8080:127.0.0.1:8080 kamdem@<ip>` puis `http://localhost:8080`.

Les secrets restent dans ces fichiers et dans les secrets GitHub. `.env.example` documente les clés sans valeurs réelles.

Variables prévues : `DATABASE_URL`, `SESSION_SECRET`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `NODE_ENV`, `APP_ORIGIN`, `TZ_RULES=Africa/Douala`.

## 5. Temps

- Stockage en UTC.
- Règles métier en `Africa/Douala`, calculées côté serveur.
- L’heure du téléphone n’est jamais une preuve d’envoi.
- En test uniquement, une horloge simulée fixe l’instant serveur. Elle est absente en production.

Jour civil J = date à Douala.

## 6. Règles métier proposées

### Pastille d’envoi du bilan du jour J

| Envoi | Pastille |
|---|---|
| Avant J+1 à 9h00 | à temps |
| De J+1 à 9h00 jusqu’à J+1 23h59 | en retard |
| À partir de J+2 à 0h00, ou jamais | manqué |

Proposition pour le week-end, à confirmer : un bilan de samedi ou dimanche devient manqué après la fin de sa semaine (lundi 0h00), et reste rattrapable jusqu’au dimanche suivant. Il compte dans la semaine du jour concerné.

### Couleur d’une habitude

| Type | Vert | Orange | Rouge | Points |
|---|---|---|---|---|
| Quantité | objectif atteint | plus que zéro | zéro | `min(1, fait / objectif)` |
| Heure | à l’heure | dans la tolérance | au-delà | 1 / 0,5 / 0 |
| Oui/non | oui | sans objet | non | 1 / 0 |

Tolérance d’heure : réglée par le coach, 30 minutes par défaut.

Score = somme des points / nombre d’habitudes actives × 100, arrondi à l’entier.

Série = jours consécutifs avec un bilan envoyé à temps.

### Semaine, alerte, retrait, rattrapage

- Semaine : lundi 0h00 au dimanche 23h59, heure de Douala.
- Deux pastilles manquées dans la même semaine : l’application propose le retrait. Le coach confirme. Les compteurs de rouges repartent à zéro chaque semaine.
- Un bilan manqué peut être rempli jusqu’à la fin de sa semaine. Il est marqué rattrapé. La pastille reste manquée.
- Un membre voit des autres membres de son groupe leur nom et leurs pastilles. Objectifs, saisies et score restent réservés au membre et à son coach.
- Un coach ne voit que son groupe. Un membre d’un autre groupe est invisible.

### Rappels proposés

- 21h00 le jour J si le bilan n’est pas envoyé.
- 8h00 le jour J+1 si le bilan n’est toujours pas envoyé.
- HTTPS requis pour un vrai téléphone. US13 seulement.

## 7. Modèle de données

```mermaid
erDiagram
  groups ||--|| users : coached_by
  groups ||--o{ users : contains
  users ||--o{ sessions : has
  groups ||--o{ invitations : issues
  users ||--o{ invitations : creates
  users ||--o{ habits : owns
  users ||--o{ daily_reports : writes
  users ||--o{ push_subscriptions : has
  habits ||--o{ habit_entries : records
  daily_reports ||--o{ habit_entries : contains
  users ||--o{ alerts : about
  users ||--o{ withdrawal_proposals : about
  users ||--o{ audit_events : causes
```

### `groups`

| Colonne | Rôle |
|---|---|
| `id` | UUID |
| `coach_id` | unique, le coach du groupe |
| `created_at` | UTC |

Un coach = un groupe. `groups.coach_id` est unique.

### `users`

| Colonne | Rôle |
|---|---|
| `id` | UUID |
| `group_id` | groupe du compte |
| `phone_e164` | unique, normalisé |
| `display_name` | nom visible |
| `role` | `coach` ou `member` |
| `pin_hash` | argon2id, jamais renvoyé |
| `status` | `invited`, `active`, `withdrawn` |
| `created_at`, `updated_at` | UTC |

L’inscription d’un coach crée le compte `coach`, le groupe, et lie `groups.coach_id`. Aucune variable d’environnement ne crée de compte. Un membre invité rejoint le groupe du coach qui a créé le lien.

### `sessions`

`id`, `user_id`, `token_hash`, `expires_at`, `revoked_at`, `created_at`.

### `login_attempts`

`phone_e164`, `ip`, `attempted_at`, `success`. Sert à limiter les essais.

### `invitations`

`id`, `group_id`, `token_hash`, `created_by`, `expires_at`, `used_at`, `used_by`, `purpose` (`join` ou `pin_reset`).

Le jeton en clair n’est montré qu’à la création. La base ne garde que le hash.

### `habits`

`id`, `user_id`, `domain`, `name`, `type` (`quantity`, `time`, `boolean`), `target_value`, `unit`, `target_time`, `tolerance_minutes`, `repeat_mode` (`daily` ou `weekdays`), `weekdays` (jours ISO 1 = lundi … 7 = dimanche), `status` (`pending`, `active`, `rejected`, `archived`), `created_at`, `validated_at`, `validated_by`.

Fréquence : `daily` = tous les jours, `weekdays` = uniquement les jours choisis. Une habitude ne compte que les jours prévus.

### `daily_reports`

`id`, `user_id`, `report_date` (date Douala), `status` (`draft`, `submitted`, `caught_up`), `submitted_at` UTC, `punctuality` (`on_time`, `late`, `missed`), `score`, `created_at`, `updated_at`.

Contrainte : un seul bilan par membre et par date.

### `habit_entries`

`id`, `report_id`, `habit_id`, `quantity_value`, `time_value`, `boolean_value`, `color` calculée serveur, `points` calculés serveur.

### `alerts`

`id`, `group_id`, `user_id`, `week_start`, `kind` (`one_miss`), `created_at`, `dismissed_at`. Une alerte par membre et par semaine, visible seulement par le coach du groupe.

### `withdrawal_proposals`

`id`, `group_id`, `user_id`, `week_start`, `status` (`proposed`, `confirmed`, `cancelled`), `confirmed_by`, `confirmed_at`.

### `push_subscriptions`

`id`, `user_id`, `endpoint`, `p256dh`, `auth`, `created_at`. Un membre ne gère que ses abonnements.

### `audit_events`

Journal minimal des actions sensibles : connexion, invitation, validation, envoi, retrait.

Les droits ne reposent pas sur un identifiant envoyé par le client. L’API charge l’utilisateur de la session, puis vérifie le rôle, le `group_id` et la propriété de chaque ressource. Une ressource d’un autre groupe est traitée comme inexistante.

## 8. API

Préfixe `/api`. JSON. Cookie de session. Erreurs : `{ "error": "code", "message": "texte français" }`.

Les messages d’échec de connexion restent identiques, que le numéro existe ou non.

### Socle et session

| Méthode | Chemin | Qui | Effet |
|---|---|---|---|
| GET | `/api/health` | public | santé API + base |
| POST | `/api/auth/register` | public | le coach crée son compte et son groupe |
| POST | `/api/auth/login` | public | téléphone + PIN |
| POST | `/api/auth/logout` | connecté | révoque la session |
| GET | `/api/auth/me` | connecté | profil courant et groupe |

### Invitation

| Méthode | Chemin | Qui | Effet |
|---|---|---|---|
| POST | `/api/invitations` | coach | crée un lien pour son groupe |
| GET | `/api/invitations/:token` | public | dit si le lien est utilisable, sans fuite |
| POST | `/api/invitations/:token/accept` | public | crée le membre dans le groupe du lien, avec son PIN |
| POST | `/api/members/:id/pin-reset` | coach | crée un lien de réinitialisation pour un membre de son groupe |

### Habitudes

| Méthode | Chemin | Qui | Effet |
|---|---|---|---|
| GET | `/api/habits` | membre | ses habitudes |
| POST | `/api/habits` | membre | propose |
| GET | `/api/members/:id/habits` | coach | habitudes d’un membre de son groupe |
| POST | `/api/habits/:id/validate` | coach | valide, ajuste, tolérance |
| POST | `/api/habits/:id/reject` | coach | refuse |

### Saisie et bilan

| Méthode | Chemin | Qui | Effet |
|---|---|---|---|
| GET | `/api/reports/today` | membre | brouillon du jour |
| PUT | `/api/reports/today/entries/:habitId` | membre | saisie, brouillon |
| POST | `/api/reports/today/submit` | membre | envoi, heure serveur |
| POST | `/api/reports/:date/catch-up` | membre | rattrapage dans le délai |
| GET | `/api/reports/:date` | membre ou coach | détail autorisé, même groupe |

### Suivi

| Méthode | Chemin | Qui | Effet |
|---|---|---|---|
| GET | `/api/me/score` | membre | score et série |
| GET | `/api/tracker?week=` | connecté | noms et pastilles de son groupe seulement |
| GET | `/api/alerts` | coach | membres à un rouge dans son groupe |
| GET | `/api/withdrawals` | coach | propositions de son groupe |
| POST | `/api/withdrawals/:id/confirm` | coach | retire un membre de son groupe |
| GET | `/api/history?range=week\|month` | membre ou coach | historique autorisé, même groupe |
| GET | `/api/share/today` | membre | texte WhatsApp de son bilan |
| GET | `/api/members/:id/nudge` | coach | texte de relance pour un membre de son groupe, sans exposer le numéro aux membres |
| POST | `/api/push/subscribe` | connecté | abonnement du compte courant |
| DELETE | `/api/push/subscribe` | connecté | désabonnement |

Les routes coach refusent un membre avec 403. Un identifiant d’un autre groupe donne 404, sans données. Le coach A ne liste, ne valide, ne relance ni ne retire rien du groupe B.

## 9. Sécurité

- PIN hashé argon2id. Jamais journalisé, jamais renvoyé.
- PIN proposé : 6 chiffres. À confirmer.
- Essais limités : 5 échecs puis pause de 15 minutes, par numéro et par IP.
- Cookie `achieve_session` : `httpOnly`, `Secure`, `SameSite=Lax`, `Path=/`.
- Jeton de session aléatoire, seul le hash est stocké. Déconnexion = révocation serveur.
- CSRF : cookie `SameSite=Lax` + en-tête `Origin` contrôlé sur les écritures.
- Droits vérifiés par l’API à chaque route, y compris le cloisonnement par groupe.
- Un coach ne reçoit jamais la liste, les pastilles, les scores, les alertes ni les invitations d’un autre groupe.
- Entrées validées et échappées. Un nom d’habitude n’est jamais interprété comme HTML.
- PostgreSQL lié à `127.0.0.1`. US00 vérifie qu’il n’est pas joignable depuis Internet.
- En-têtes : `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.
- Pas de secret dans Git. Pas de PIN, pas de jeton d’invitation, pas de clé VAPID dans les logs.
- Un membre retiré : sessions révoquées, connexion refusée.
- Rappels : pas d’envoi vers l’abonnement d’un autre, pas d’envoi de masse hors des rappels prévus.

## 10. Écrans

Mobile d’abord. Largeurs de contrôle : 320, 360, 390, 430, 768, 1280, portrait et paysage. Pas de défilement horizontal de page. Boutons d’au moins 44 px. Zones sûres respectées.

| Écran | US |
|---|---|
| Accueil / coquille | US00 |
| Inscription coach, connexion, déconnexion | US02 |
| Invitation, choix du PIN | US01 |
| Proposition d’habitudes | US03 |
| Profil (déconnexion) | US03 |
| Navigation connectée : barre du bas en texte seul (Accueil, Habitudes, Profil) | US03 |
| Validation coach | US04 |
| Check-list du jour | US05 |
| Envoi du bilan | US06 |
| Score et série | US07 |
| Tracker de la semaine | US08 |
| Alertes coach | US09 |
| Retrait | US10 |
| Rattrapage | US11 |
| Partage WhatsApp | US12 |
| Rappels | US13 |
| Relance WhatsApp | US14 |
| Historique | US15 |

## 11. CI/CD

Déclenchement : push sur `main`, donc seulement après « US validée ».

### Solution proposée, plus sûre que d’ouvrir SSH à GitHub

Un runner GitHub Actions **auto-hébergé**, installé dans `/home/kamdem`, qui tourne sous l’utilisateur `kamdem`.

Pourquoi : GitHub n’a pas besoin d’une clé SSH du VPS. Le runner sort vers GitHub. Le déploiement reste local. Aucun port supplémentaire.

Étapes du pipeline :

1. Récupérer le commit de `main`.
2. Installer les dépendances.
3. Construire la version de production.
4. Lancer **toute** la batterie de tests sur ce build, base `achieve_test`.
5. Sauvegarder `achieve_prod`.
6. Publier la nouvelle version dans un dossier de release.
7. Redémarrer le processus prod.
8. Vérifier `/api/health`.
9. Si la santé échoue : revenir à la release précédente et à la sauvegarde si une migration a été appliquée.

Tant que le runner n’est pas installé, la solution de repli reste celle du cahier : GitHub Actions se connecte en SSH avec `kamdem` et une clé dédiée rangée dans les secrets GitHub. Cette clé ne servirait qu’au déploiement.

HTTPS et nom de domaine : à traiter avant la prod réelle. La configuration demandera `sudo`, que vous lancerez. Sans domaine, la prod reste sur `127.0.0.1:8081`.

## 12. Sauvegarde et retour arrière

- Avant chaque déploiement : `pg_dump` de `achieve_prod` vers `/home/kamdem/backups/achieve/`, hors Git.
- Conserver les 14 dernières sauvegardes.
- Chaque release prod est un dossier horodaté. Le processus pointe vers la release courante.
- Retour arrière applicatif : repointer vers la release précédente, redémarrer, revérifier la santé.
- Retour arrière données : restaurer le dump pris juste avant le déploiement, uniquement si une migration a modifié le schéma ou les données.
- Les migrations sont additives autant que possible. Une migration destructive demande un accord explicite.

## 13. Processus Node

- Dev : API en watch + Vite, un seul point d’entrée `127.0.0.1:8080`.
- Prod : `node` sert `/api` et les fichiers construits.
- Relance : service utilisateur, sans `sudo` si possible (`systemd --user` ou équivalent dans `/home/kamdem`). Si une commande `sudo` devient nécessaire, elle vous sera donnée avec son explication.

## 14. Hors V1

Messagerie intégrée, paiement. Le cloisonnement par groupe est déjà dans le modèle V1. Plusieurs coachs peuvent créer leur compte dès la V1. Rien hors backlog sans demande.

## 15. Décisions retenues

1. Semaine du lundi au dimanche.
2. Règle week-end des pastilles et du rattrapage, telle que formulée plus haut.
3. Tolérance d’heure par habitude, 30 minutes par défaut.
4. Rappels à 21h et 8h.
5. Connexion téléphone + PIN, PIN à 6 chiffres.
6. Template HabitFlow (MIT) comme point de départ visuel.
7. Runner GitHub auto-hébergé plutôt que SSH depuis GitHub.
8. Groupes : un coach par groupe, isolation totale. Chaque coach crée son compte et son groupe. Aucun compte précréé.

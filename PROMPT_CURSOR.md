# Mission

Tu développes **Achieve**, une PWA de suivi d'habitudes, en français.
Lis d'abord `docs/EXPLICATION.md`, `docs/BACKLOG.md`, `.cursor/rules/achieve.mdc` et, s'il existe, `docs/AVANCEMENT.md`.

## Où tu travailles
- **Tout se fait sur le VPS** : code, dépendances, serveur de dev, tests, builds, prod. Rien sur mon PC.
- Uniquement avec l'utilisateur `kamdem`, dans son dossier `/home/kamdem` (projet dans `/home/kamdem/achieve`). Jamais de `sudo` ni de `root`.
- **Pas de Docker.** Seul PostgreSQL tourne dans un conteneur, que j'installe et gère moi-même. N'exécute aucune commande `docker` ; connecte-toi à la base par `127.0.0.1:5432` avec les variables de `.env`.
- Installe Node et les outils dans `/home/kamdem` (par exemple avec nvm).
- Si quelque chose exige `sudo`, arrête-toi et donne-moi la commande avec son explication : je la lancerai.

## Avant tout code : deux documents à me faire approuver
1. `docs/ARCHITECTURE.md` : schéma (Mermaid), composants, modèle de données, API, sécurité, environnements dev/test/prod, CI/CD, sauvegarde et retour arrière.
2. `docs/TESTS.md` : ta méthode, et pour **chaque US** du backlog la liste des cas unitaires, intégration, E2E et evil, avec le résultat attendu.
Attends que j'écrive « Architecture approuvée » et « Tests approuvés ». Toute modification ultérieure demande mon accord.

## Mobile d'abord : très responsive
- Conçu pour smartphone, puis adapté à la tablette et au bureau. Largeurs testées : 320, 360, 390, 430, 768 et 1280 px, en portrait et paysage.
- Aucun défilement horizontal de la page ; boutons d'au moins 44 px ; texte lisible sans zoom ; clavier adapté ; zones sûres (encoches).
- E2E Playwright sur profils Android (Chromium) et iPhone (WebKit).

## Design
- Pars d'un template de productivité mobile-friendly sous licence MIT, Apache 2.0 ou équivalent, choisi par toi. N'en crée pas un de zéro, ne copie aucun produit. Cite-le dans `CREDITS.md`.
- Je le juge au fil des US ; modifie-le selon mes remarques.
- Police Plus Jakarta Sans (auto-hébergée). Logo : `brand/`.

## Pile technique (à confirmer dans l'architecture)
React, Vite, TypeScript, Tailwind, vite-plugin-pwa ; Node, Fastify, PostgreSQL ; Vitest, Playwright. En prod, l'API Node sert aussi les fichiers de la PWA.

## Environnements (données et bases séparées)
- **Dev** : serveur de développement avec rechargement automatique (Vite et API en mode watch), sur `127.0.0.1:8080`. **Aucun build de production pendant qu'on travaille sur une US.**
- **Test** : base `achieve_test`, vidée par les tests automatiques.
- **Prod** : la version finale, construite seulement à partir des US validées. Jamais de données de test.
- Accès au dev : `ssh -L 8080:127.0.0.1:8080 kamdem@<ip>` puis `http://localhost:8080`.

## CI/CD
- Déclenché par un push sur `main`, donc seulement après une US validée.
- Étapes : build de production, **toute la batterie de tests sur ce build**, sauvegarde de la base prod, déploiement, vérification de santé, retour à la version précédente en cas d'échec.
- GitHub Actions qui se connecte en SSH avec `kamdem` et une clé dédiée rangée dans les secrets GitHub. Propose une autre solution dans l'architecture si tu en as une plus sûre.
- Avant la mise en prod réelle, demande-moi le nom de domaine et propose-moi la configuration HTTPS (elle demandera `sudo`, que je lancerai). Sans domaine, la prod reste sur `127.0.0.1:8081`.

## Cycle de chaque US (ordre du graphe de dépendances)
1. Annonce l'US, ses dépendances, ses critères et ses tests.
2. Crée la branche `us/USxx` ; code l'API et l'écran.
3. Écris les tests approuvés.
4. Rejoue **toute** la batterie : unitaires, intégration, E2E et evil de cette US **et de toutes les précédentes** (non-régression).
5. Donne-moi le lien dev, les étapes de mon E2E et le résultat réel (réussis, échoués, non exécutés).
6. **Arrête-toi.** Je teste. Si je demande des corrections : corrige et rejoue tout.
7. Seulement quand j'écris « US validée » : mets à jour `docs/AVANCEMENT.md`, commite, fusionne dans `main`, pousse, suis le pipeline et confirme la version en prod.
8. N'entame pas l'US suivante sans mon accord.

Ne désactive ni n'affaiblis un test pour le faire passer.
Règles de date à tester avec une horloge simulée (jamais en prod) : 08:59, 09:00, 23:59, 00:00, changement de semaine, week-end, coucher visé à 23h et réalisé à 00h30.

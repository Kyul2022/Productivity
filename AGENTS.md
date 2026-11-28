# AGENTS.md — Productivité

Guide court pour agents et contributeurs sur **ce monorepo uniquement**.

## Périmètre

- **Travailler ici :** [Kyul2022/Productivity](https://github.com/Kyul2022/Productivity)
- **Ne pas modifier :** `mireillembonda-coder/infinity-planner`, `mireillembonda-coder/selah-infinity-challenge` (références lecture seule pour le portage)
- **Backend unique :** projet Supabase `ituvmqlwvypsbkbmeyfg` — schémas `planner`, `defi`, tables partagées dans `public`

## Conventions

- UI en **français** (labels, README, messages utilisateur)
- Secrets : uniquement dans `.env` local ou GitHub Secrets / Vars — jamais committer de clés
- Front : clé **publishable** seulement (`VITE_SUPABASE_*`) ; **jamais** `service_role` dans `apps/web`
- Modules : `apps/web/src/modules/planner/` (Infinity porté) ; `apps/web/src/modules/defi/` (Selah porté)
- Migrations : fichiers SQL horodatés sous `supabase/migrations/` — doc collage SQL Editor dans `supabase/docs/appliquer-sql.md`

## Auth

- UI e-mail : `/compte` + lien Compte dans le shell (`lib/auth.tsx` + `AuthProvider`)
- `/reglages` = préférences app seulement (pas de connexion / pas d’URL Supabase en UI)
- Env : `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY` uniquement — **ne jamais afficher** URL/clés/debug à l’utilisateur
- Redirect confirm / reset : `{origin}{BASE_URL}compte` — configurer Site URL + Redirect URLs dans Supabase (voir `supabase/docs/appliquer-sql.md`)

## Module Planner

- Source de vérité locale : `localStorage` clé `infinity-planner-v1` + IndexedDB `infinity-images` (vision board)
- UI : boot vanilla scopé (`modules/planner/legacy/boot.js`) monté par `PlannerApp.tsx` — parity avec l’app standalone
- Tables cibles : `planner.years`, `planner.months`, `planner.weeks`, `planner.days`
- Sync cloud : `modules/planner/lib/supabaseSync.ts` — local d’abord ; push si session ; pull au login si local vide

## Module Défi

- Source de vérité locale : `localStorage` (clés Selah + `selah-infinity-cloud-id`)
- Tables cibles : `defi.configs`, `defi.daily_scores`, `defi.weekly_scores`, `defi.progress`
- Sync cloud : `modules/defi/lib/supabaseSync.ts` — local d’abord ; push après sauvegarde si session

## Commandes utiles

```bash
npm install
npm run dev      # apps/web
npm run build
npm run lint
```

## Navigation cible

Shell type **hub Maxit** :

- `/` Accueil = grille d’apps (Planner, Défi, placeholders) — pas de bas de nav listant tous les modules
- `/planner`, `/defi` = modules **plein écran** (chrome shell masqué ; barre « ← Accueil »)
- Retour navigateur / bouton Accueil → hub
- `/compte`, `/reglages` = pages hub (header + bas de nav Accueil · Compte · Réglages)

## Déploiement

Workflow `deploy.yml` : push sur `main` → build Vite avec `GITHUB_PAGES=true` (base `/Productivity/`) → artifact Pages. Activer Pages « GitHub Actions » une fois sur le dépôt.

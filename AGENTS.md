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

## Module Planner

- Source de vérité locale : `localStorage` clé `infinity-planner-v1` + IndexedDB `infinity-images` (vision board)
- UI : boot vanilla scopé (`modules/planner/legacy/boot.js`) monté par `PlannerApp.tsx` — parity avec l’app standalone
- Tables cibles : `planner.years`, `planner.months`, `planner.weeks`, `planner.days`
- Sync cloud : stubs dans `modules/planner/lib/supabaseSync.ts` (après Auth)

## Module Défi

- Source de vérité locale : `localStorage` (clés Selah)
- Tables cibles : `defi.configs`, `defi.daily_scores`, `defi.weekly_scores`, `defi.progress`
- Sync cloud : stubs dans `modules/defi/lib/supabaseSync.ts` (après Auth)

## Commandes utiles

```bash
npm install
npm run dev      # apps/web
npm run build
npm run lint
```

## Navigation cible

`/` Accueil · `/planner` Planner · `/defi` Défi · `/reglages` Réglages

## Déploiement

Workflow `deploy.yml` : push sur `main` → build Vite avec `GITHUB_PAGES=true` (base `/Productivity/`) → artifact Pages. Activer Pages « GitHub Actions » une fois sur le dépôt.

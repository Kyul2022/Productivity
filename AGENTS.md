# AGENTS.md — Productivité

Guide court pour agents et contributeurs sur **ce monorepo uniquement**.

## Périmètre

- **Travailler ici :** [Kyul2022/Productivity](https://github.com/Kyul2022/Productivity)
- **Ne pas modifier :** `mireillembonda-coder/infinity-planner`, `mireillembonda-coder/selah-infinity-challenge` (références lecture seule pour le portage)
- **Backend unique :** projet Supabase `ituvmqlwvypsbkbmeyfg` — schémas `planner`, `defi`, tables partagées dans `public`

## Conventions

- UI en **français** (labels, README, messages utilisateur)
- Secrets : uniquement dans `.env` local ou GitHub Secrets / Vars — jamais committer de clés
- Front : clé **publishable** seulement (`VITE_SUPABASE_*`) ; jamais `service_role` dans `apps/web`
- Modules : pages placeholder sous `apps/web/src/pages/` ; logique métier à brancher progressivement
- Migrations : fichiers SQL horodatés sous `supabase/migrations/`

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

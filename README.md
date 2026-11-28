# Productivité

Monorepo PWA qui unifie **Infinity Planner** et **Selah Infinity Challenge** derrière un shell unique (français), avec Supabase pour l’auth et la sync.

Repo : [Kyul2022/Productivity](https://github.com/Kyul2022/Productivity) (transfert prévu vers `mireillembonda-coder`).

## Stack

- **Front :** Vite + React + TypeScript + `vite-plugin-pwa`
- **Routing :** Accueil · Planner · Défi · Réglages
- **Backend :** un projet Supabase (`planner` + `defi` + `public.profiles`)
- **Déploiement :** GitHub Actions → GitHub Pages (workflow `.github/workflows/deploy.yml`)

## Structure

```
apps/web/                 # PWA (Vite)
supabase/migrations/      # SQL de démarrage + RLS stubs
.env.example              # variables documentées (sans secrets)
AGENTS.md                 # repères pour agents / contributeurs
```

Les repos de référence `infinity-planner` et `selah-infinity-challenge` restent séparés ; on y lit seulement, on n’y commit pas.

## Démarrage local

Prérequis : Node 22+ (npm).

```bash
cp .env.example .env
# Renseigner VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY

npm install
npm run dev
```

Ouvrir l’URL Vite (souvent `http://localhost:5173`). Build / preview :

```bash
npm run build
npm run preview
```

## Variables d’environnement

| Variable | Rôle |
|---|---|
| `VITE_SUPABASE_URL` | URL du projet Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clé publishable (navigateur) |

`.env` est gitignored. Pour Pages, définir `vars.VITE_SUPABASE_URL` et `secrets.VITE_SUPABASE_PUBLISHABLE_KEY` dans le dépôt, puis activer **Settings → Pages → Source : GitHub Actions**.

## Base de données

Appliquer `supabase/migrations/20261128100000_init.sql` (CLI Supabase ou SQL Editor) pour créer les schémas `planner` / `defi`, `public.profiles` et les policies RLS de base.

## Licence / ownership

Owner temporaire GitHub : Kyul2022. Produit destiné à la famille Infinity / Selah.

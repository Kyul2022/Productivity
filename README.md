# Productivité

Monorepo PWA qui unifie **Infinity Planner** et **Selah Infinity Challenge** derrière un shell unique (français), avec Supabase pour l’auth et la sync.

Repo : [Kyul2022/Productivity](https://github.com/Kyul2022/Productivity) (transfert prévu vers `mireillembonda-coder`).

## Stack

- **Front :** Vite + React + TypeScript + `vite-plugin-pwa`
- **Routing :** hub Accueil (grille d’apps) · modules plein écran Planner / Défi · Compte · Réglages
- **Backend :** un projet Supabase (`planner` + `defi` + `public.profiles`)
- **Déploiement :** GitHub Actions → GitHub Pages (workflow `.github/workflows/deploy.yml`)

## Structure

```
apps/web/                      # PWA (Vite)
  src/modules/planner/         # Port Infinity (localStorage + IndexedDB → schema planner)
  src/modules/defi/            # Port Selah (localStorage → schema defi)
supabase/migrations/           # SQL + RLS
supabase/docs/appliquer-sql.md # Coller le SQL dans le SQL Editor
.env.example                   # variables documentées (sans secrets)
AGENTS.md                      # repères pour agents / contributeurs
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

`.env` est gitignored. **Jamais** de clé `service_role` dans l’app.

Pour Pages : `vars.VITE_SUPABASE_URL` + `secrets.VITE_SUPABASE_PUBLISHABLE_KEY`, puis **Settings → Pages → Source : GitHub Actions**.

## Base de données (SQL Editor si pas de CLI)

1. Ouvrir le projet Supabase → **SQL** → **New query**
2. Coller puis **Run**, dans l’ordre :
   - `supabase/migrations/20261128100000_init.sql`
   - `supabase/migrations/20261128200000_complete_schemas.sql`
3. **Project Settings → API → Exposed schemas** : ajouter `planner` et `defi`
4. **Authentication → Email** + **URL Configuration** (Site URL / Redirect URLs) — voir [`supabase/docs/appliquer-sql.md`](supabase/docs/appliquer-sql.md)

## Compte

- Connexion / inscription / reset mot de passe / déconnexion sur **`/compte`** (lien « Compte » dans le header)
- **Réglages** (`/reglages`) : préférences app seulement — pas d’auth, pas d’URL/clés techniques en UI
- Sans compte : tout reste en localStorage
- Avec compte : sync vers `planner.*` et `defi.*` (RLS `user_id = auth.uid()`)

## Shell (hub Maxit)

- L’accueil liste les sous-apps ; ouvrir Planner ou Défi les affiche en plein écran (sans bas de nav shell)
- « ← Accueil » ou le retour navigateur ramène au hub
- Compte / Réglages restent accessibles depuis le hub (pas de navbar imbriquée)

## Module Planner

Port de [Infinity Planner](https://github.com/mireillembonda-coder/infinity-planner) :

- UI FR (parcours ∞ 8 étapes, mois, semaine, jour, vision board, voix, Google Agenda / ICS)
- Persistance **localStorage** (`infinity-planner-v1`) + **IndexedDB** (`infinity-images`) — compatible avec l’app standalone
- Habillage rose / bleu, réglages et sauvegarde JSON inclus
- Sync cloud (si connecté) : `planner.years` / `months` / `weeks` / `days` (`apps/web/src/modules/planner/lib/supabaseSync.ts`)

## Module Défi

Port de [Selah Infinity Challenge](https://github.com/mireillembonda-coder/selah-infinity-challenge) :

- UI FR (accueil, suivi, calendrier, récompenses, réglages, partage WhatsApp)
- Persistance **localStorage** (`selah-infinity-config` / `selah-infinity-data`) — compatible avec l’app standalone
- Sync cloud (si connecté) : `defi.configs`, `defi.daily_scores`, `defi.weekly_scores`, `defi.progress` (`apps/web/src/modules/defi/lib/supabaseSync.ts`)

## Licence / ownership

Owner temporaire GitHub : Kyul2022. Produit destiné à la famille Infinity / Selah.

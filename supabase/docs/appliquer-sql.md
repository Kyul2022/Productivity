# Appliquer les migrations Supabase (sans CLI)

Si `supabase` CLI n’est pas installé, colle le SQL dans le **SQL Editor** du projet.

Projet : `ituvmqlwvypsbkbmeyfg`  
Dashboard → **SQL** → **New query**

## Ordre

1. Coller tout le contenu de `supabase/migrations/20261128100000_init.sql` → **Run**
2. Coller tout le contenu de `supabase/migrations/20261128200000_complete_schemas.sql` → **Run**

Les scripts sont idempotents (`if not exists` / `drop policy if exists`) : relancer n’écrase pas les données.

## Exposer les schémas à l’API

Dashboard → **Project Settings** → **API** → **Exposed schemas**  
Ajouter : `planner`, `defi` (en plus de `public`).

Sans cette étape, le client JS ne peut pas lire `supabase.schema('defi'|'planner').from(...)`.

## Auth e-mail (requis pour la sync)

1. **Authentication → Providers → Email** : activé  
2. **Confirm email** : au choix  
   - Si **ON** : après inscription, l’utilisateur doit ouvrir le mail avant de se connecter  
   - Si **OFF** : connexion immédiate après inscription (pratique en famille / démo)  
3. **Authentication → URL Configuration**  
   - **Site URL** (prod) : `https://kyul2022.github.io/Productivity/`  
   - **Redirect URLs** : ajouter  
     - `https://kyul2022.github.io/Productivity/**`  
     - `http://localhost:5173/**` (dev)  
4. L’app utilise uniquement `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY` (jamais `service_role`).

## Auth / RLS (rappel schéma)

| Zone | Règle |
|---|---|
| `public.profiles` | `id = auth.uid()` (select / insert / update) |
| `planner.*` | `user_id = auth.uid()` (all, `authenticated`) |
| `defi.*` | `user_id = auth.uid()` (all, `authenticated`) |
| Trigger | `public.handle_new_user` crée `profiles` à l’inscription |

Grants : `usage` sur schémas `planner`/`defi` pour `anon` + `authenticated` ; DML tables pour `authenticated` seulement. L’app anonyme reste en **localStorage only**.

## Correspondance Planner ↔ tables

| Stockage local | Table Supabase |
|---|---|
| `infinity-planner-v1` → `years[Y]` + profil | `planner.years` (`year` + `payload`) |
| `months['YYYY-MM']` | `planner.months` (`month` 1–12 + `payload`, FK `year_id`) |
| `weeks['YYYY-MM-DD']` (lundi) | `planner.weeks` (`week_key` + `payload`) |
| `days['YYYY-MM-DD']` | `planner.days` (`day` + `payload`) |
| IndexedDB `infinity-images` | Storage (à venir) |

**Ordre runtime :** lecture/écriture **localStorage / IndexedDB** d’abord. Si session Auth : push après sauvegarde ; au login, pull cloud seulement si le local est vide. Code : `apps/web/src/modules/planner/lib/supabaseSync.ts`.

## Correspondance Défi ↔ tables

| localStorage | Table Supabase |
|---|---|
| `selah-infinity-config` | `defi.configs` (`title` + `payload`) |
| `selah-infinity-cloud-id` | id UUID de la ligne `configs` (cache local) |
| `selah-infinity-data.days` | `defi.daily_scores` (`day` date ISO + `payload.notes` / `payload.jour`) |
| `selah-infinity-data.weeks` | `defi.weekly_scores` (`week_key` S1… + `payload`) |
| jalons | `defi.progress.payload` |

**Ordre runtime :** **localStorage** d’abord ; sync cloud si connecté (`apps/web/src/modules/defi/lib/supabaseSync.ts`). UI compte : `/compte` (pas `/reglages`).

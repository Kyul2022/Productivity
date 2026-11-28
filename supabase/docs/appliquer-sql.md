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

## Auth / RLS

- L’app n’utilise **jamais** la clé `service_role` (seule la clé **publishable** / anon dans `.env`).
- Les policies imposent `user_id = auth.uid()` (ou `profiles.id = auth.uid()`).
- Un trigger crée `public.profiles` à l’inscription.

## Correspondance Planner ↔ tables

| Stockage local | Table Supabase |
|---|---|
| `infinity-planner-v1` → `years[Y]` + profil | `planner.years` (`year` + `payload`) |
| `months['YYYY-MM']` | `planner.months` (`month` 1–12 + `payload`) |
| `weeks['YYYY-MM-DD']` (lundi) | `planner.weeks` (`week_key` + `payload`) |
| `days['YYYY-MM-DD']` | `planner.days` (`day` + `payload`) |
| IndexedDB `infinity-images` | Storage (à venir) |

Aujourd’hui le module Planner lit/écrit **localStorage / IndexedDB** en premier. Sync : `apps/web/src/modules/planner/lib/supabaseSync.ts`.

## Correspondance Défi ↔ tables

| localStorage | Table Supabase |
|---|---|
| `selah-infinity-config` | `defi.configs` (`title` + `payload`) |
| `selah-infinity-data.days` | `defi.daily_scores` (une ligne / jour) |
| `selah-infinity-data.weeks` | `defi.weekly_scores` |
| jalons | `defi.progress.payload` |

Aujourd’hui le module Défi lit/écrit **localStorage** en premier. La sync cloud se branche ensuite via `apps/web/src/modules/defi/lib/supabaseSync.ts` une fois Auth activée.

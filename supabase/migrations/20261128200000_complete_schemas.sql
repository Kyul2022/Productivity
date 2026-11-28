-- Productivité — compléter planner + defi, grants RLS, profils
-- À appliquer APRÈS 20261128100000_init.sql (CLI ou SQL Editor).
-- Pas de service_role requis côté application : policies pour `authenticated` uniquement.
-- Clé publishable (anon) suffit au client ; RLS filtre par auth.uid().

-- ---------------------------------------------------------------------------
-- Extensions utiles
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Schémas : usage API (anon = clé publishable non connectée ; authenticated = session)
-- ---------------------------------------------------------------------------
grant usage on schema planner to anon, authenticated;
grant usage on schema defi to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Profils : trigger création auto à l'inscription (SECURITY DEFINER, sans service_role app)
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Planner (Infinity) — tables de portage
-- ---------------------------------------------------------------------------
create table if not exists planner.months (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  year_id uuid not null references planner.years (id) on delete cascade,
  month int not null check (month between 1 and 12),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (year_id, month)
);

create table if not exists planner.weeks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  year_id uuid not null references planner.years (id) on delete cascade,
  week_key text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (year_id, week_key)
);

create table if not exists planner.days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  year_id uuid not null references planner.years (id) on delete cascade,
  day date not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (year_id, day)
);

alter table planner.months enable row level security;
alter table planner.weeks enable row level security;
alter table planner.days enable row level security;

drop policy if exists "planner_months_own" on planner.months;
create policy "planner_months_own"
  on planner.months for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "planner_weeks_own" on planner.weeks;
create policy "planner_weeks_own"
  on planner.weeks for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "planner_days_own" on planner.days;
create policy "planner_days_own"
  on planner.days for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop trigger if exists planner_years_set_updated_at on planner.years;
create trigger planner_years_set_updated_at
  before update on planner.years
  for each row execute function public.set_updated_at();

drop trigger if exists planner_months_set_updated_at on planner.months;
create trigger planner_months_set_updated_at
  before update on planner.months
  for each row execute function public.set_updated_at();

drop trigger if exists planner_weeks_set_updated_at on planner.weeks;
create trigger planner_weeks_set_updated_at
  before update on planner.weeks
  for each row execute function public.set_updated_at();

drop trigger if exists planner_days_set_updated_at on planner.days;
create trigger planner_days_set_updated_at
  before update on planner.days
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Défi (Selah) — config, scores jour, scores hebdo, progression (jalons)
-- Miroir localStorage : selah-infinity-config / selah-infinity-data
-- ---------------------------------------------------------------------------
create table if not exists defi.weekly_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  config_id uuid not null references defi.configs (id) on delete cascade,
  week_key text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (config_id, week_key)
);

create table if not exists defi.progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  config_id uuid not null references defi.configs (id) on delete cascade,
  -- { milestonesVus: number[], milestonesDates: Record<string, number> }
  payload jsonb not null default '{"milestonesVus":[],"milestonesDates":{}}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (config_id)
);

alter table defi.weekly_scores enable row level security;
alter table defi.progress enable row level security;

drop policy if exists "defi_weekly_scores_own" on defi.weekly_scores;
create policy "defi_weekly_scores_own"
  on defi.weekly_scores for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "defi_progress_own" on defi.progress;
create policy "defi_progress_own"
  on defi.progress for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Renforcer policies init si besoin (idempotent)
drop policy if exists "defi_configs_own" on defi.configs;
create policy "defi_configs_own"
  on defi.configs for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "defi_daily_scores_own" on defi.daily_scores;
create policy "defi_daily_scores_own"
  on defi.daily_scores for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop trigger if exists defi_configs_set_updated_at on defi.configs;
create trigger defi_configs_set_updated_at
  before update on defi.configs
  for each row execute function public.set_updated_at();

drop trigger if exists defi_weekly_scores_set_updated_at on defi.weekly_scores;
create trigger defi_weekly_scores_set_updated_at
  before update on defi.weekly_scores
  for each row execute function public.set_updated_at();

drop trigger if exists defi_progress_set_updated_at on defi.progress;
create trigger defi_progress_set_updated_at
  before update on defi.progress
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Grants tables / sequences (authenticated seulement — pas de bypass service_role côté app)
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on all tables in schema planner to authenticated;
grant select, insert, update, delete on all tables in schema defi to authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;

grant usage, select on all sequences in schema planner to authenticated;
grant usage, select on all sequences in schema defi to authenticated;

alter default privileges in schema planner
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema defi
  grant select, insert, update, delete on tables to authenticated;

-- ---------------------------------------------------------------------------
-- Commentaires pour le dashboard Supabase
-- ---------------------------------------------------------------------------
comment on schema planner is 'Infinity Planner — exposer dans Settings → API → Exposed schemas';
comment on schema defi is 'Selah Infinity Challenge — exposer dans Settings → API → Exposed schemas';
comment on table defi.configs is 'Config défi (= localStorage selah-infinity-config dans payload + colonnes)';
comment on table defi.daily_scores is 'Scores quotidiens ; payload = notes par item_id (0|1|3)';
comment on table defi.weekly_scores is 'Cotation hebdo ; week_key = S1..Sn ; payload = notes par item_id';
comment on table defi.progress is 'Jalons / séries vus (milestonesVus, milestonesDates)';

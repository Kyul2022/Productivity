-- Productivité — schéma de démarrage
-- Schémas métier : planner (Infinity) + defi (Selah)
-- Profils partagés dans public.profiles
-- RLS : stubs (auth.uid()) — à affiner par table lors du portage des modules

create schema if not exists planner;
create schema if not exists defi;

grant usage on schema planner to authenticated, service_role;
grant usage on schema defi to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Profils (public)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  locale text not null default 'fr',
  theme text not null default 'forest',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- Planner stubs (Infinity)
-- ---------------------------------------------------------------------------
create table if not exists planner.years (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  year int not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, year)
);

alter table planner.years enable row level security;

create policy "planner_years_own"
  on planner.years for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Défi stubs (Selah)
-- ---------------------------------------------------------------------------
create table if not exists defi.configs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Mon défi',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table defi.configs enable row level security;

create policy "defi_configs_own"
  on defi.configs for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create table if not exists defi.daily_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  config_id uuid not null references defi.configs (id) on delete cascade,
  day date not null,
  score numeric(5, 2),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (config_id, day)
);

alter table defi.daily_scores enable row level security;

create policy "defi_daily_scores_own"
  on defi.daily_scores for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

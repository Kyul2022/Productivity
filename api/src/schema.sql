CREATE TABLE IF NOT EXISTS schema_migrations (
  id TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS groups (
  id UUID PRIMARY KEY,
  coach_id UUID UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(id),
  phone_e164 TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('coach', 'member')),
  pin_hash TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('invited', 'active', 'withdrawn')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'groups_coach_id_fkey'
  ) THEN
    ALTER TABLE groups
      ADD CONSTRAINT groups_coach_id_fkey
      FOREIGN KEY (coach_id) REFERENCES users(id);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS login_attempts (
  id UUID PRIMARY KEY,
  phone_e164 TEXT NOT NULL,
  ip TEXT NOT NULL,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  success BOOLEAN NOT NULL
);

CREATE INDEX IF NOT EXISTS login_attempts_phone_time_idx
  ON login_attempts (phone_e164, attempted_at DESC);

CREATE INDEX IF NOT EXISTS login_attempts_ip_time_idx
  ON login_attempts (ip, attempted_at DESC);

CREATE TABLE IF NOT EXISTS audit_events (
  id UUID PRIMARY KEY,
  actor_id UUID REFERENCES users(id),
  action TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS invitations (
  id UUID PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES groups(id),
  token_hash TEXT NOT NULL UNIQUE,
  created_by UUID NOT NULL REFERENCES users(id),
  target_user_id UUID REFERENCES users(id),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  used_by UUID REFERENCES users(id),
  purpose TEXT NOT NULL CHECK (purpose IN ('join', 'pin_reset')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS invitations_group_id_idx
  ON invitations (group_id);

CREATE TABLE IF NOT EXISTS habits (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  domain TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('quantity', 'time', 'boolean')),
  target_value NUMERIC,
  unit TEXT,
  target_time TEXT,
  tolerance_minutes INTEGER,
  repeat_mode TEXT NOT NULL DEFAULT 'daily' CHECK (repeat_mode IN ('daily', 'weekdays')),
  weekdays SMALLINT[] NOT NULL DEFAULT ARRAY[1, 2, 3, 4, 5, 6, 7]::SMALLINT[],
  status TEXT NOT NULL CHECK (status IN ('pending', 'active', 'rejected', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  validated_at TIMESTAMPTZ,
  validated_by UUID REFERENCES users(id)
);

ALTER TABLE habits
  ADD COLUMN IF NOT EXISTS repeat_mode TEXT NOT NULL DEFAULT 'daily';

ALTER TABLE habits
  ADD COLUMN IF NOT EXISTS weekdays SMALLINT[] NOT NULL DEFAULT ARRAY[1, 2, 3, 4, 5, 6, 7]::SMALLINT[];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'habits_repeat_mode_check'
  ) THEN
    ALTER TABLE habits
      ADD CONSTRAINT habits_repeat_mode_check
      CHECK (repeat_mode IN ('daily', 'weekdays'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS habits_user_id_idx
  ON habits (user_id);

CREATE TABLE IF NOT EXISTS daily_reports (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  report_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'submitted', 'caught_up')),
  submitted_at TIMESTAMPTZ,
  punctuality TEXT CHECK (punctuality IS NULL OR punctuality IN ('on_time', 'late', 'missed')),
  score INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, report_date)
);

CREATE INDEX IF NOT EXISTS daily_reports_user_date_idx
  ON daily_reports (user_id, report_date);

CREATE TABLE IF NOT EXISTS habit_entries (
  id UUID PRIMARY KEY,
  report_id UUID NOT NULL REFERENCES daily_reports(id),
  habit_id UUID NOT NULL REFERENCES habits(id),
  quantity_value NUMERIC,
  time_value TEXT,
  boolean_value BOOLEAN,
  color TEXT NOT NULL CHECK (color IN ('green', 'orange', 'red')),
  points NUMERIC NOT NULL,
  UNIQUE (report_id, habit_id)
);

CREATE INDEX IF NOT EXISTS habit_entries_report_id_idx
  ON habit_entries (report_id);

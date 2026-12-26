import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type pg from "pg";

const schemaPath = resolve(fileURLToPath(new URL("./schema.sql", import.meta.url)));

export async function migrate(pool: pg.Pool): Promise<void> {
  const sql = readFileSync(schemaPath, "utf8");
  await pool.query(sql);
  await pool.query(
    `INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING`,
    ["us02_auth"],
  );
  await pool.query(
    `INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING`,
    ["us01_invitations"],
  );
  await pool.query(
    `INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING`,
    ["us03_habits"],
  );
  await pool.query(
    `INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING`,
    ["us03_habit_schedule"],
  );
  await pool.query(
    `INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING`,
    ["us04_habit_validation"],
  );
}

export async function resetTestDatabase(pool: pg.Pool, databaseName: string): Promise<void> {
  if (databaseName !== "achieve_test") {
    throw new Error("Refusing to reset a non-test database");
  }

  const existing = await pool.query<{
    users: string | null;
    invitations: string | null;
    habits: string | null;
  }>(
    `SELECT
        to_regclass('public.users') AS users,
        to_regclass('public.invitations') AS invitations,
        to_regclass('public.habits') AS habits`,
  );
  if (!existing.rows[0]?.users) {
    return;
  }

  const tables = ["audit_events", "login_attempts", "sessions", "users", "groups", "schema_migrations"];
  if (existing.rows[0].habits) {
    tables.unshift("habits");
  }
  if (existing.rows[0].invitations) {
    tables.unshift("invitations");
  }

  await pool.query(`TRUNCATE TABLE ${tables.join(", ")} RESTART IDENTITY CASCADE`);
}

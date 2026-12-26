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
}

export async function resetTestDatabase(pool: pg.Pool, databaseName: string): Promise<void> {
  if (databaseName !== "achieve_test") {
    throw new Error("Refusing to reset a non-test database");
  }

  const existing = await pool.query<{ users: string | null; invitations: string | null }>(
    `SELECT to_regclass('public.users') AS users, to_regclass('public.invitations') AS invitations`,
  );
  if (!existing.rows[0]?.users) {
    return;
  }

  if (existing.rows[0].invitations) {
    await pool.query(`
      TRUNCATE TABLE
        invitations,
        audit_events,
        login_attempts,
        sessions,
        users,
        groups,
        schema_migrations
      RESTART IDENTITY CASCADE
    `);
    return;
  }

  await pool.query(`
    TRUNCATE TABLE
      audit_events,
      login_attempts,
      sessions,
      users,
      groups,
      schema_migrations
    RESTART IDENTITY CASCADE
  `);
}

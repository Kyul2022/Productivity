import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const rootDir = resolve(fileURLToPath(new URL("..", import.meta.url)));
const certDir = resolve(rootDir, "e2e/.certs");
const keyPath = resolve(certDir, "key.pem");
const certPath = resolve(certDir, "cert.pem");

function loadEnv(filePath) {
  const env = {};
  for (const line of readFileSync(filePath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const index = trimmed.indexOf("=");
    env[trimmed.slice(0, index)] = trimmed.slice(index + 1);
  }
  return env;
}

mkdirSync(certDir, { recursive: true });
const openssl = spawnSync(
  "openssl",
  [
    "req",
    "-x509",
    "-newkey",
    "rsa:2048",
    "-sha256",
    "-nodes",
    "-keyout",
    keyPath,
    "-out",
    certPath,
    "-days",
    "2",
    "-subj",
    "/CN=localhost",
  ],
  { stdio: "ignore" },
);
if (openssl.status !== 0) {
  throw new Error("Unable to create E2E HTTPS certificates");
}

const testEnv = loadEnv(resolve(rootDir, ".env.test"));
const pool = new pg.Pool({ connectionString: testEnv.DATABASE_URL, max: 1 });
await pool.query(`
  DO $$
  BEGIN
    IF to_regclass('public.users') IS NOT NULL THEN
      IF to_regclass('public.habit_entries') IS NOT NULL THEN
        TRUNCATE TABLE
          habit_entries,
          daily_reports,
          habits,
          invitations,
          audit_events,
          login_attempts,
          sessions,
          users,
          groups,
          schema_migrations
        RESTART IDENTITY CASCADE;
      ELSIF to_regclass('public.habits') IS NOT NULL THEN
        TRUNCATE TABLE
          habits,
          invitations,
          audit_events,
          login_attempts,
          sessions,
          users,
          groups,
          schema_migrations
        RESTART IDENTITY CASCADE;
      ELSIF to_regclass('public.invitations') IS NOT NULL THEN
        TRUNCATE TABLE
          invitations,
          audit_events,
          login_attempts,
          sessions,
          users,
          groups,
          schema_migrations
        RESTART IDENTITY CASCADE;
      ELSE
        TRUNCATE TABLE
          audit_events,
          login_attempts,
          sessions,
          users,
          groups,
          schema_migrations
        RESTART IDENTITY CASCADE;
      END IF;
    END IF;
  END $$;
`);
await pool.end();

function run(command, args, extraEnv = {}, cwd = rootDir) {
  return spawn(command, args, {
    cwd,
    stdio: "inherit",
    env: { ...process.env, ...testEnv, ...extraEnv },
  });
}

const api = run("npm", ["run", "start", "-w", "api"], {
  ACHIEVE_ENV: "test",
  PORT: "3012",
  HOST: "127.0.0.1",
  APP_ORIGIN: "https://localhost:8082",
});

const web = run(
  "npx",
  ["vite", "--host", "127.0.0.1", "--port", "8082", "--strictPort"],
  {
    WEB_PORT: "8082",
    API_PROXY_TARGET: "http://127.0.0.1:3012",
    E2E_HTTPS: "1",
    E2E_TLS_KEY: keyPath,
    E2E_TLS_CERT: certPath,
  },
  resolve(rootDir, "web"),
);

function shutdown() {
  api.kill("SIGTERM");
  web.kill("SIGTERM");
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

api.on("exit", (code) => {
  if (code && code !== 0) process.exit(code);
});
web.on("exit", (code) => {
  if (code && code !== 0) process.exit(code);
});

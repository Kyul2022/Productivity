import { mkdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(fileURLToPath(new URL("..", import.meta.url)));
const envPath = resolve(rootDir, ".env.prod");
const envText = readFileSync(envPath, "utf8");
const databaseUrl = envText
  .split("\n")
  .map((line) => line.trim())
  .find((line) => line.startsWith("DATABASE_URL="))
  ?.slice("DATABASE_URL=".length);

if (!databaseUrl) {
  console.error("Missing required configuration: DATABASE_URL");
  process.exit(1);
}

const backupDir = resolve(rootDir, "..", "backups", "achieve");
mkdirSync(backupDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const target = resolve(backupDir, `achieve_prod_${stamp}.sql`);

const result = spawnSync("pg_dump", [databaseUrl, "-f", target], {
  stdio: "inherit",
});

if (result.status !== 0) {
  console.error("Production backup failed");
  process.exit(result.status ?? 1);
}

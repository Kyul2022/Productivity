import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "./config.js";
import { createPool } from "./db.js";
import { loadEnvFile, resolveEnvName } from "./env.js";
import { buildApp } from "./app.js";

const rootDir = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const envName = resolveEnvName();

try {
  loadEnvFile(rootDir, envName);
  const config = loadConfig(process.env, {
    envName,
    staticDir: resolve(rootDir, "web/dist"),
  });
  const pool = createPool(config.databaseUrl);
  const app = await buildApp(config, pool);

  await app.listen({ host: config.host, port: config.port });
  console.log(`Achieve API listening on http://${config.host}:${config.port}`);
} catch (error) {
  const message = error instanceof Error ? error.message : "Startup failed";
  console.error(message);
  process.exit(1);
}

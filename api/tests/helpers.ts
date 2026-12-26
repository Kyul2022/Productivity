import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { FastifyInstance } from "fastify";
import type pg from "pg";
import { buildApp } from "../src/app.js";
import { loadConfig, type AppConfig } from "../src/config.js";
import { createPool } from "../src/db.js";
import { loadEnvFile } from "../src/env.js";
import { migrate, resetTestDatabase } from "../src/migrate.js";

export const rootDir = resolve(fileURLToPath(new URL("../..", import.meta.url)));
export const TEST_ORIGIN = "http://127.0.0.1:8080";

export type TestApp = {
  app: FastifyInstance;
  pool: pg.Pool;
  config: AppConfig;
};

export async function startTestApp(): Promise<TestApp> {
  loadEnvFile(rootDir, "test");
  const config = loadConfig(process.env, {
    envName: "test",
    staticDir: resolve(rootDir, "web/dist"),
  });
  const pool = createPool(config.databaseUrl);
  await migrate(pool);
  await resetTestDatabase(pool, "achieve_test");
  await migrate(pool);
  const app = await buildApp({ ...config, serveStatic: false, publicOrigin: TEST_ORIGIN }, pool);
  return { app, pool, config };
}

export async function stopTestApp(ctx: TestApp): Promise<void> {
  await ctx.app.close();
  await ctx.pool.end();
}

export async function registerCoach(
  app: FastifyInstance,
  payload: { displayName: string; phone: string; pin: string; role?: string },
  origin = TEST_ORIGIN,
  remoteAddress = "127.0.0.1",
) {
  return app.inject({
    method: "POST",
    url: "/api/auth/register",
    remoteAddress,
    headers: {
      origin,
      "content-type": "application/json",
    },
    payload,
  });
}

export async function login(
  app: FastifyInstance,
  phone: string,
  pin: string,
  origin = TEST_ORIGIN,
  remoteAddress = "127.0.0.1",
) {
  return app.inject({
    method: "POST",
    url: "/api/auth/login",
    remoteAddress,
    headers: {
      origin,
      "content-type": "application/json",
    },
    payload: { phone, pin },
  });
}

export function cookieHeader(response: { cookies: Array<{ name: string; value: string }> }): string {
  return response.cookies.map((cookie) => `${cookie.name}=${cookie.value}`).join("; ");
}

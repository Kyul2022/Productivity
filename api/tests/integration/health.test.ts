import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type pg from "pg";
import { buildApp } from "../../src/app.js";
import { databaseNameFromUrl, loadConfig } from "../../src/config.js";
import { createPool } from "../../src/db.js";
import { loadEnvFile } from "../../src/env.js";

const rootDir = resolve(fileURLToPath(new URL("../../..", import.meta.url)));

describe("U00 integration", () => {
  let pool: pg.Pool;
  let app: FastifyInstance;

  beforeAll(async () => {
    loadEnvFile(rootDir, "test");
    const config = loadConfig(process.env, {
      envName: "test",
      staticDir: resolve(rootDir, "web/dist"),
    });
    pool = createPool(config.databaseUrl);
    app = await buildApp({ ...config, serveStatic: false }, pool);
  });

  afterAll(async () => {
    await app.close();
    await pool.end();
  });

  it("U00-I1 GET /api/health returns 200 when API and database are reachable", async () => {
    const response = await app.inject({ method: "GET", url: "/api/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok", database: "up" });
  });

  it("U00-I3 uses only the test database", async () => {
    const config = loadConfig(process.env, { envName: "test" });
    expect(databaseNameFromUrl(config.databaseUrl)).toBe("achieve_test");
    const result = await pool.query("select current_database() as name");
    expect(result.rows[0]?.name).toBe("achieve_test");
  });

  it("U00-X3 does not serve environment files", async () => {
    for (const url of ["/.env", "/.env.dev", "/.env.test", "/.env.prod", "/api/.env"]) {
      const response = await app.inject({ method: "GET", url });
      expect(response.statusCode).toBe(404);
      expect(response.body).not.toContain("DATABASE_URL");
      expect(response.body).not.toContain("SESSION_SECRET");
    }
  });
});

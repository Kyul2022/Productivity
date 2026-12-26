import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type pg from "pg";
import { buildApp } from "../../src/app.js";
import { loadConfig } from "../../src/config.js";
import { createPool } from "../../src/db.js";
import { loadEnvFile } from "../../src/env.js";

const rootDir = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const staticDir = resolve(rootDir, "web/dist");

describe("U00 static build", () => {
  let pool: pg.Pool;
  let app: FastifyInstance;

  beforeAll(async () => {
    if (!existsSync(resolve(staticDir, "index.html"))) {
      throw new Error("web/dist is missing; run the test build first");
    }
    loadEnvFile(rootDir, "test");
    const config = loadConfig(process.env, { envName: "test", staticDir });
    pool = createPool(config.databaseUrl);
    app = await buildApp({ ...config, serveStatic: true, staticDir }, pool);
  });

  afterAll(async () => {
    await app.close();
    await pool.end();
  });

  it("U00-I2 serves the homepage from the Node process", async () => {
    const response = await app.inject({ method: "GET", url: "/" });
    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("Achieve");
    expect(response.body).toContain("id=\"root\"");
  });
});

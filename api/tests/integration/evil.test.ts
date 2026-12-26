import { execFile } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import pg from "pg";
import { loadEnvFile } from "../../src/env.js";

const execFileAsync = promisify(execFile);
const rootDir = resolve(fileURLToPath(new URL("../../..", import.meta.url)));

const SKIP_DIRS = new Set([".git", "node_modules", "dist", "coverage", "playwright-report", "test-results"]);
const SECRET_FILES = new Set([".env", ".env.dev", ".env.test", ".env.prod"]);

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const rel = relative(rootDir, full);
    if (SKIP_DIRS.has(entry)) continue;
    if (statSync(full).isDirectory()) {
      walk(full, files);
    } else {
      files.push(rel);
    }
  }
  return files;
}

describe("U00 evil", () => {
  it("U00-X1 refuses PostgreSQL connections from outside the machine", async () => {
    const { stdout } = await execFileAsync("ss", ["-ltn"]);
    expect(stdout).toMatch(/127\.0\.0\.1:5432/);
    expect(stdout).not.toMatch(/0\.0\.0\.0:5432/);
    expect(stdout).not.toMatch(/\[::\]:5432/);

    const client = new pg.Client({
      host: "45.85.147.225",
      port: 5432,
      user: "achieve_app",
      password: "unused",
      database: "achieve_test",
      connectionTimeoutMillis: 3000,
    });

    await expect(client.connect()).rejects.toThrow();
  });

  it("U00-X2 finds no real secret in project files intended for Git", async () => {
    loadEnvFile(rootDir, "test");
    const secrets = [process.env.DATABASE_URL, process.env.SESSION_SECRET].filter(
      (value): value is string => Boolean(value && value.length > 8),
    );

    const files = walk(rootDir);
    expect(files.some((file) => SECRET_FILES.has(file))).toBe(true);
    expect(files.includes(".env.example")).toBe(true);

    for (const file of files) {
      if (SECRET_FILES.has(file)) continue;
      const content = readFileSync(join(rootDir, file), "utf8");
      for (const secret of secrets) {
        expect(content.includes(secret), `${file} contains a secret`).toBe(false);
      }
    }
  });
});

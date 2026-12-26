import { describe, expect, it } from "vitest";
import { databaseNameFromUrl, loadConfig } from "../../src/config.js";
import { resolveEnvName } from "../../src/env.js";

describe("U00 config", () => {
  it("U00-U1 fails when required variables are missing without exposing values", () => {
    expect(() => loadConfig({ SESSION_SECRET: "super-secret-value" })).toThrow(
      "Missing required configuration: DATABASE_URL",
    );
    expect(() => loadConfig({ DATABASE_URL: "postgres://user:secret@127.0.0.1:5432/achieve_dev" })).toThrow(
      "Missing required configuration: SESSION_SECRET",
    );

    try {
      loadConfig({});
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      expect(message).toContain("DATABASE_URL");
      expect(message).toContain("SESSION_SECRET");
      expect(message).not.toContain("secret");
      expect(message).not.toContain("postgres://");
    }
  });

  it("U00-U2 keeps API and PWA on the same public origin in dev", () => {
    const config = loadConfig(
      {
        DATABASE_URL: "postgres://achieve_app:unused@127.0.0.1:5432/achieve_dev",
        SESSION_SECRET: "unit-test-secret",
      },
      { envName: "dev" },
    );

    expect(config.publicOrigin).toBe("http://127.0.0.1:8080");
    expect(resolveEnvName("development")).toBe("dev");
    expect(databaseNameFromUrl(config.databaseUrl)).toBe("achieve_dev");
  });
});

import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";

const CANDIDATES = [
  process.env.PG_DUMP,
  "/usr/lib/postgresql/17/bin/pg_dump",
  "/usr/lib/postgresql/17/bin/pg_dump.bin",
  "pg_dump",
].filter(Boolean);

function versionOf(binary) {
  const result = spawnSync(binary, ["--version"], { encoding: "utf8" });
  if (result.status !== 0) {
    return null;
  }
  return `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
}

export function resolvePgDump() {
  for (const candidate of CANDIDATES) {
    if (candidate !== "pg_dump" && !existsSync(candidate)) {
      continue;
    }
    const version = versionOf(candidate);
    if (version && /\b17\./.test(version)) {
      return { binary: candidate, version };
    }
  }

  throw new Error("pg_dump 17 is required for production backup");
}

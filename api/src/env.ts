import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { config as loadDotenv } from "dotenv";

export type AchieveEnvName = "dev" | "test" | "prod";

export function resolveEnvName(raw = process.env.ACHIEVE_ENV ?? process.env.NODE_ENV): AchieveEnvName {
  if (raw === "test") return "test";
  if (raw === "prod" || raw === "production") return "prod";
  return "dev";
}

export function envFilePath(rootDir: string, envName: AchieveEnvName): string {
  return resolve(rootDir, `.env.${envName}`);
}

export function loadEnvFile(rootDir: string, envName = resolveEnvName()): string {
  const filePath = envFilePath(rootDir, envName);
  if (!existsSync(filePath)) {
    throw new Error(`Missing environment file for ${envName}`);
  }
  loadDotenv({ path: filePath, override: false });
  return filePath;
}

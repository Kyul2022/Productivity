export type AppConfig = {
  envName: "dev" | "test" | "prod";
  databaseUrl: string;
  sessionSecret: string;
  host: string;
  port: number;
  serveStatic: boolean;
  staticDir: string;
  publicOrigin: string;
};

const REQUIRED_KEYS = ["DATABASE_URL", "SESSION_SECRET"] as const;

export function loadConfig(
  env: NodeJS.ProcessEnv = process.env,
  options: { envName?: "dev" | "test" | "prod"; staticDir?: string } = {},
): AppConfig {
  const missing = REQUIRED_KEYS.filter((key) => !env[key] || env[key]?.trim() === "");
  if (missing.length > 0) {
    throw new Error(`Missing required configuration: ${missing.join(", ")}`);
  }

  const envName = options.envName ?? "dev";
  const serveStatic = env.SERVE_STATIC === "1" || envName === "prod";
  const port = Number(env.PORT ?? (envName === "prod" ? "8081" : "3010"));

  return {
    envName,
    databaseUrl: env.DATABASE_URL as string,
    sessionSecret: env.SESSION_SECRET as string,
    host: env.HOST ?? "127.0.0.1",
    port,
    serveStatic,
    staticDir: options.staticDir ?? env.STATIC_DIR ?? "",
    publicOrigin: env.APP_ORIGIN ?? (envName === "prod" ? "http://127.0.0.1:8081" : "http://127.0.0.1:8080"),
  };
}

export function databaseNameFromUrl(databaseUrl: string): string {
  try {
    return new URL(databaseUrl).pathname.replace(/^\//, "");
  } catch {
    throw new Error("DATABASE_URL is invalid");
  }
}

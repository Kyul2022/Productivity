export function allowedOrigins(publicOrigin: string): Set<string> {
  const origins = new Set<string>([publicOrigin]);
  try {
    const url = new URL(publicOrigin);
    if (url.hostname === "127.0.0.1") {
      origins.add(`${url.protocol}//localhost${url.port ? `:${url.port}` : ""}`);
    }
    if (url.hostname === "localhost") {
      origins.add(`${url.protocol}//127.0.0.1${url.port ? `:${url.port}` : ""}`);
    }
  } catch {
    // Keep the configured origin only.
  }
  return origins;
}

export function isAllowedOrigin(origin: string | undefined, publicOrigin: string): boolean {
  if (!origin) return false;
  return allowedOrigins(publicOrigin).has(origin);
}

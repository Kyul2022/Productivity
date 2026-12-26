import { existsSync } from "node:fs";
import { resolve } from "node:path";
import Fastify, { type FastifyInstance } from "fastify";
import cookie from "@fastify/cookie";
import helmet from "@fastify/helmet";
import fastifyStatic from "@fastify/static";
import type { AppConfig } from "./config.js";
import { registerAuth } from "./auth.js";
import { pingDatabase } from "./db.js";
import { registerHabits } from "./habits.js";
import { registerInvitations } from "./invitations.js";
import { registerReports } from "./reports.js";
import { registerTracker } from "./tracker.js";
import { migrate } from "./migrate.js";
import type pg from "pg";

const ENV_FILE_PATTERN = /(^|\/)\.env(\.|$)/i;

export async function buildApp(config: AppConfig, pool: pg.Pool): Promise<FastifyInstance> {
  const app = Fastify({
    logger: false,
  });

  await migrate(pool);

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:"],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        workerSrc: ["'self'"],
        manifestSrc: ["'self'"],
      },
    },
    referrerPolicy: { policy: "no-referrer" },
  });

  await app.register(cookie);
  await registerAuth(app, pool, config);
  await registerInvitations(app, pool, config);
  await registerHabits(app, pool, config);
  await registerReports(app, pool, config);
  await registerTracker(app, pool, config);

  app.addHook("onRequest", async (request, reply) => {
    reply.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    if (ENV_FILE_PATTERN.test(request.url.split("?")[0] ?? "")) {
      return reply.code(404).send({ error: "not_found", message: "Introuvable" });
    }
  });

  app.get("/api/health", async (_request, reply) => {
    try {
      await pingDatabase(pool);
      return { status: "ok", database: "up" };
    } catch {
      return reply.code(503).send({ status: "error", database: "down" });
    }
  });

  if (config.serveStatic) {
    const staticDir = resolve(config.staticDir);
    if (!existsSync(staticDir)) {
      throw new Error("Static directory is missing");
    }

    await app.register(fastifyStatic, {
      root: staticDir,
      prefix: "/",
      decorateReply: true,
    });

    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith("/api/")) {
        return reply.code(404).send({ error: "not_found", message: "Introuvable" });
      }
      if (ENV_FILE_PATTERN.test(request.url.split("?")[0] ?? "")) {
        return reply.code(404).send({ error: "not_found", message: "Introuvable" });
      }
      return reply.sendFile("index.html");
    });
  } else {
    app.setNotFoundHandler((request, reply) => {
      if (ENV_FILE_PATTERN.test(request.url.split("?")[0] ?? "")) {
        return reply.code(404).send({ error: "not_found", message: "Introuvable" });
      }
      return reply.code(404).send({ error: "not_found", message: "Introuvable" });
    });
  }

  return app;
}

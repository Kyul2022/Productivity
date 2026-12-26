import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type pg from "pg";
import type { AppConfig } from "./config.js";
import { isLoginPaused, LOGIN_PAUSE_MINUTES } from "./loginLimit.js";
import { isAllowedOrigin } from "./origin.js";
import { hashPin, isValidPin, verifyPin } from "./pin.js";
import { normalizePhone } from "./phone.js";
import { coachRegistrationFieldErrors, validateCoachRegistration } from "./register.js";
import {
  createSessionToken,
  hashSessionToken,
  newId,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  sessionCookieOptions,
} from "./session.js";

const INVALID_LOGIN = { error: "invalid_credentials", message: "Téléphone ou PIN incorrect." };
const PAUSED_LOGIN = { error: "too_many_attempts", message: "Trop d'essais. Réessayez plus tard." };
const AUTH_REQUIRED = { error: "unauthorized", message: "Connexion requise" };
const NOT_FOUND = { error: "not_found", message: "Introuvable" };
const INVALID_REGISTER = { error: "invalid_registration", message: "Inscription impossible. Vérifiez les champs." };
const PHONE_TAKEN = {
  error: "phone_taken",
  message: "Ce numéro est déjà utilisé.",
  fields: { phone: "Ce numéro est déjà utilisé." },
};

export type AuthUser = {
  id: string;
  groupId: string;
  phoneE164: string;
  displayName: string;
  role: "coach" | "member";
  status: "invited" | "active" | "withdrawn";
};

type UserRow = {
  id: string;
  group_id: string;
  phone_e164: string;
  display_name: string;
  role: "coach" | "member";
  pin_hash: string;
  status: "invited" | "active" | "withdrawn";
};

let dummyHashPromise: Promise<string> | null = null;

function dummyHash(): Promise<string> {
  dummyHashPromise ??= hashPin("000000");
  return dummyHashPromise;
}

export function publicUser(user: AuthUser) {
  return {
    id: user.id,
    displayName: user.displayName,
    role: user.role,
    status: user.status,
    group: { id: user.groupId },
  };
}

export async function publicProfile(pool: pg.Pool, user: AuthUser) {
  const profile = publicUser(user);
  if (user.role !== "member") {
    return profile;
  }

  const coach = await pool.query<{ display_name: string }>(
    `SELECT u.display_name
       FROM groups g
       JOIN users u ON u.id = g.coach_id
      WHERE g.id = $1`,
    [user.groupId],
  );
  return {
    ...profile,
    mentorName: coach.rows[0]?.display_name ?? null,
  };
}

function mapUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    groupId: row.group_id,
    phoneE164: row.phone_e164,
    displayName: row.display_name,
    role: row.role,
    status: row.status,
  };
}

async function countRecentFailures(pool: pg.Pool, phone: string, ip: string): Promise<number> {
  const result = await pool.query<{ phone_failures: string; ip_failures: string }>(
    `SELECT
        (SELECT count(*) FROM login_attempts
          WHERE success = false
            AND phone_e164 = $1
            AND attempted_at > now() - ($3 || ' minutes')::interval) AS phone_failures,
        (SELECT count(*) FROM login_attempts
          WHERE success = false
            AND ip = $2
            AND attempted_at > now() - ($3 || ' minutes')::interval) AS ip_failures`,
    [phone, ip, String(LOGIN_PAUSE_MINUTES)],
  );
  const phoneFailures = Number(result.rows[0]?.phone_failures ?? 0);
  const ipFailures = Number(result.rows[0]?.ip_failures ?? 0);
  return Math.max(phoneFailures, ipFailures);
}

async function recordAttempt(pool: pg.Pool, phone: string, ip: string, success: boolean): Promise<void> {
  await pool.query(
    `INSERT INTO login_attempts (id, phone_e164, ip, success) VALUES ($1, $2, $3, $4)`,
    [newId(), phone, ip, success],
  );
}

export async function writeAudit(pool: pg.Pool, actorId: string | null, action: string): Promise<void> {
  await pool.query(`INSERT INTO audit_events (id, actor_id, action) VALUES ($1, $2, $3)`, [
    newId(),
    actorId,
    action,
  ]);
}

export async function loadSessionUser(
  pool: pg.Pool,
  config: AppConfig,
  request: FastifyRequest,
): Promise<AuthUser | null> {
  const token = request.cookies[SESSION_COOKIE];
  if (!token) return null;

  const tokenHash = hashSessionToken(token, config.sessionSecret);
  const result = await pool.query<UserRow>(
    `SELECT u.id, u.group_id, u.phone_e164, u.display_name, u.role, u.pin_hash, u.status
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1
        AND s.revoked_at IS NULL
        AND s.expires_at > now()`,
    [tokenHash],
  );
  const row = result.rows[0];
  if (!row || row.status !== "active") {
    return null;
  }
  return mapUser(row);
}

export async function requireUser(
  pool: pg.Pool,
  config: AppConfig,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<AuthUser | null> {
  const user = await loadSessionUser(pool, config, request);
  if (!user) {
    reply.code(401).send(AUTH_REQUIRED);
    return null;
  }
  return user;
}

export async function openSession(
  pool: pg.Pool,
  config: AppConfig,
  reply: FastifyReply,
  user: AuthUser,
): Promise<void> {
  const token = createSessionToken();
  const tokenHash = hashSessionToken(token, config.sessionSecret);
  await pool.query(
    `INSERT INTO sessions (id, user_id, token_hash, expires_at)
     VALUES ($1, $2, $3, now() + ($4 || ' milliseconds')::interval)`,
    [newId(), user.id, tokenHash, String(SESSION_TTL_MS)],
  );
  reply.setCookie(SESSION_COOKIE, token, {
    ...sessionCookieOptions(),
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function registerAuth(app: FastifyInstance, pool: pg.Pool, config: AppConfig): Promise<void> {
  app.addHook("onRequest", async (request, reply) => {
    if (request.method === "GET" || request.method === "HEAD" || request.method === "OPTIONS") {
      return;
    }
    if (!request.url.startsWith("/api/")) {
      return;
    }
    const origin = request.headers.origin;
    if (!isAllowedOrigin(origin, config.publicOrigin)) {
      return reply.code(403).send({ error: "forbidden", message: "Requête refusée" });
    }
  });

  app.post("/api/auth/register", async (request, reply) => {
    const body = (request.body ?? {}) as {
      displayName?: unknown;
      phone?: unknown;
      pin?: unknown;
      role?: unknown;
    };
    const fieldErrors = coachRegistrationFieldErrors(body);
    const registration = validateCoachRegistration(body);
    if (!registration) {
      return reply.code(400).send({ ...INVALID_REGISTER, fields: fieldErrors });
    }

    const existing = await pool.query(`SELECT id FROM users WHERE phone_e164 = $1`, [registration.phoneE164]);
    if (existing.rowCount && existing.rowCount > 0) {
      return reply.code(409).send(PHONE_TAKEN);
    }

    const groupId = newId();
    const coachId = newId();
    const pinHash = await hashPin(registration.pin);
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      await client.query(`INSERT INTO groups (id) VALUES ($1)`, [groupId]);
      await client.query(
        `INSERT INTO users (id, group_id, phone_e164, display_name, role, pin_hash, status)
         VALUES ($1, $2, $3, $4, 'coach', $5, 'active')`,
        [coachId, groupId, registration.phoneE164, registration.displayName, pinHash],
      );
      await client.query(`UPDATE groups SET coach_id = $1 WHERE id = $2`, [coachId, groupId]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
      if (code === "23505") {
        return reply.code(409).send(PHONE_TAKEN);
      }
      throw error;
    } finally {
      client.release();
    }

    const user: AuthUser = {
      id: coachId,
      groupId,
      phoneE164: registration.phoneE164,
      displayName: registration.displayName,
      role: "coach",
      status: "active",
    };
    await writeAudit(pool, coachId, "coach_registered");
    await openSession(pool, config, reply, user);
    return reply.code(201).send(await publicProfile(pool, user));
  });

  app.post("/api/auth/login", async (request, reply) => {
    const body = (request.body ?? {}) as { phone?: unknown; pin?: unknown };
    const phone = typeof body.phone === "string" ? normalizePhone(body.phone) : null;
    const pin = typeof body.pin === "string" ? body.pin : "";
    const ip = request.ip;

    if (!phone || !isValidPin(pin)) {
      await verifyPin(await dummyHash(), pin || "000000");
      return reply.code(401).send(INVALID_LOGIN);
    }

    const failures = await countRecentFailures(pool, phone, ip);
    if (isLoginPaused(failures)) {
      await verifyPin(await dummyHash(), pin);
      return reply.code(429).send(PAUSED_LOGIN);
    }

    const found = await pool.query<UserRow>(
      `SELECT id, group_id, phone_e164, display_name, role, pin_hash, status
         FROM users WHERE phone_e164 = $1`,
      [phone],
    );
    const row = found.rows[0];
    const pinOk = await verifyPin(row?.pin_hash ?? (await dummyHash()), pin);
    const allowed = Boolean(row && pinOk && row.status === "active");

    if (!allowed) {
      await recordAttempt(pool, phone, ip, false);
      await writeAudit(pool, row?.id ?? null, "login_failed");
      return reply.code(401).send(INVALID_LOGIN);
    }

    await recordAttempt(pool, phone, ip, true);
    await writeAudit(pool, row.id, "login_succeeded");
    await openSession(pool, config, reply, mapUser(row));
    return publicProfile(pool, mapUser(row));
  });

  app.post("/api/auth/logout", async (request, reply) => {
    const user = await requireUser(pool, config, request, reply);
    if (!user) return;

    const token = request.cookies[SESSION_COOKIE];
    if (token) {
      await pool.query(`UPDATE sessions SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL`, [
        hashSessionToken(token, config.sessionSecret),
      ]);
    }
    await writeAudit(pool, user.id, "logout");
    reply.clearCookie(SESSION_COOKIE, sessionCookieOptions());
    return reply.code(204).send();
  });

  app.get("/api/auth/me", async (request, reply) => {
    const user = await requireUser(pool, config, request, reply);
    if (!user) return;
    return publicProfile(pool, user);
  });

  app.get("/api/groups/:id", async (request, reply) => {
    const user = await requireUser(pool, config, request, reply);
    if (!user) return;

    const groupId = (request.params as { id: string }).id;
    if (groupId !== user.groupId) {
      return reply.code(404).send(NOT_FOUND);
    }

    const group = await pool.query<{ id: string }>(`SELECT id FROM groups WHERE id = $1`, [user.groupId]);
    if (!group.rows[0]) {
      return reply.code(404).send(NOT_FOUND);
    }
    return { id: group.rows[0].id };
  });
}

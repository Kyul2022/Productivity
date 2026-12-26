import type { FastifyInstance } from "fastify";
import type pg from "pg";
import type { AppConfig } from "./config.js";
import {
  openSession,
  publicProfile,
  requireUser,
  writeAudit,
  type AuthUser,
} from "./auth.js";
import {
  createInvitationToken,
  hashInvitationToken,
  invitationExpiresAt,
  invitationUrl,
  isInvitationUsable,
  type InvitationPurpose,
} from "./invitation.js";
import { hashPin, isValidPin } from "./pin.js";
import { coachRegistrationFieldErrors, validateCoachRegistration } from "./register.js";
import { newId, SESSION_COOKIE, sessionCookieOptions } from "./session.js";

const NOT_FOUND = { error: "not_found", message: "Introuvable" };
const FORBIDDEN = { error: "forbidden", message: "Action refusée" };
const INVALID_INVITATION = { error: "invalid_invitation", message: "Ce lien n'est plus utilisable." };
const INVALID_ACCEPT = { error: "invalid_registration", message: "Inscription impossible. Vérifiez les champs." };
const INVALID_PIN = {
  error: "invalid_pin",
  message: "Le PIN doit contenir exactement 6 chiffres.",
  fields: { pin: "Le PIN doit contenir exactement 6 chiffres." },
};
const PHONE_TAKEN = {
  error: "phone_taken",
  message: "Ce numéro est déjà utilisé.",
  fields: { phone: "Ce numéro est déjà utilisé." },
};

type InvitationRow = {
  id: string;
  group_id: string;
  token_hash: string;
  created_by: string;
  target_user_id: string | null;
  expires_at: Date;
  used_at: Date | null;
  used_by: string | null;
  purpose: InvitationPurpose;
};

type MemberRow = {
  id: string;
  display_name: string;
  status: "invited" | "active" | "withdrawn";
  pending_habit_count: string | number;
};

async function requireCoach(
  pool: pg.Pool,
  config: AppConfig,
  request: Parameters<typeof requireUser>[2],
  reply: Parameters<typeof requireUser>[3],
): Promise<AuthUser | null> {
  const user = await requireUser(pool, config, request, reply);
  if (!user) return null;
  if (user.role !== "coach") {
    reply.code(403).send(FORBIDDEN);
    return null;
  }
  return user;
}

async function loadInvitationByToken(
  pool: pg.Pool,
  token: string,
  secret: string,
): Promise<InvitationRow | null> {
  if (!token) return null;
  const result = await pool.query<InvitationRow>(
    `SELECT id, group_id, token_hash, created_by, target_user_id, expires_at, used_at, used_by, purpose
       FROM invitations
      WHERE token_hash = $1`,
    [hashInvitationToken(token, secret)],
  );
  return result.rows[0] ?? null;
}

function usableInvitation(row: InvitationRow | null, now = new Date()): InvitationRow | null {
  if (!row) return null;
  if (!isInvitationUsable({ expiresAt: row.expires_at, usedAt: row.used_at }, now)) {
    return null;
  }
  return row;
}

export async function registerInvitations(
  app: FastifyInstance,
  pool: pg.Pool,
  config: AppConfig,
): Promise<void> {
  app.post("/api/invitations", async (request, reply) => {
    const coach = await requireCoach(pool, config, request, reply);
    if (!coach) return;

    const token = createInvitationToken();
    const tokenHash = hashInvitationToken(token, config.sessionSecret);
    const expiresAt = invitationExpiresAt();
    await pool.query(
      `INSERT INTO invitations (id, group_id, token_hash, created_by, expires_at, purpose)
       VALUES ($1, $2, $3, $4, $5, 'join')`,
      [newId(), coach.groupId, tokenHash, coach.id, expiresAt.toISOString()],
    );
    await writeAudit(pool, coach.id, "invitation_created");
    return reply.code(201).send({
      url: invitationUrl(config.publicOrigin, token),
      expiresAt: expiresAt.toISOString(),
    });
  });

  app.get("/api/invitations/:token", async (request, reply) => {
    const token = (request.params as { token: string }).token;
    const invitation = usableInvitation(await loadInvitationByToken(pool, token, config.sessionSecret));
    if (!invitation) {
      return reply.code(404).send(NOT_FOUND);
    }
    return { usable: true, purpose: invitation.purpose };
  });

  app.post("/api/invitations/:token/accept", async (request, reply) => {
    const token = (request.params as { token: string }).token;
    const body = (request.body ?? {}) as {
      displayName?: unknown;
      phone?: unknown;
      pin?: unknown;
    };

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const locked = await client.query<InvitationRow>(
        `SELECT id, group_id, token_hash, created_by, target_user_id, expires_at, used_at, used_by, purpose
           FROM invitations
          WHERE token_hash = $1
          FOR UPDATE`,
        [hashInvitationToken(token, config.sessionSecret)],
      );
      const invitation = usableInvitation(locked.rows[0] ?? null);
      if (!invitation) {
        await client.query("ROLLBACK");
        return reply.code(404).send(INVALID_INVITATION);
      }

      if (invitation.purpose === "pin_reset") {
        const pin = typeof body.pin === "string" ? body.pin : "";
        if (!isValidPin(pin) || !invitation.target_user_id) {
          await client.query("ROLLBACK");
          return reply.code(400).send(INVALID_PIN);
        }

        const member = await client.query<{
          id: string;
          group_id: string;
          phone_e164: string;
          display_name: string;
          role: "coach" | "member";
          status: "invited" | "active" | "withdrawn";
        }>(
          `SELECT id, group_id, phone_e164, display_name, role, status
             FROM users
            WHERE id = $1`,
          [invitation.target_user_id],
        );
        const row = member.rows[0];
        if (!row || row.group_id !== invitation.group_id || row.role !== "member" || row.status !== "active") {
          await client.query("ROLLBACK");
          return reply.code(404).send(INVALID_INVITATION);
        }

        const pinHash = await hashPin(pin);
        await client.query(`UPDATE users SET pin_hash = $1, updated_at = now() WHERE id = $2`, [pinHash, row.id]);
        await client.query(
          `UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`,
          [row.id],
        );
        await client.query(`UPDATE invitations SET used_at = now(), used_by = $1 WHERE id = $2`, [
          row.id,
          invitation.id,
        ]);
        await client.query("COMMIT");

        const user: AuthUser = {
          id: row.id,
          groupId: row.group_id,
          phoneE164: row.phone_e164,
          displayName: row.display_name,
          role: row.role,
          status: row.status,
        };
        await writeAudit(pool, row.id, "pin_reset");
        reply.clearCookie(SESSION_COOKIE, sessionCookieOptions());
        return reply.code(200).send(await publicProfile(pool, user));
      }

      const fieldErrors = coachRegistrationFieldErrors(body);
      const registration = validateCoachRegistration(body);
      if (!registration) {
        await client.query("ROLLBACK");
        return reply.code(400).send({ ...INVALID_ACCEPT, fields: fieldErrors });
      }

      const existing = await client.query(`SELECT id FROM users WHERE phone_e164 = $1`, [registration.phoneE164]);
      if (existing.rowCount && existing.rowCount > 0) {
        await client.query("ROLLBACK");
        return reply.code(409).send(PHONE_TAKEN);
      }

      const memberId = newId();
      const pinHash = await hashPin(registration.pin);
      try {
        await client.query(
          `INSERT INTO users (id, group_id, phone_e164, display_name, role, pin_hash, status)
           VALUES ($1, $2, $3, $4, 'member', $5, 'active')`,
          [memberId, invitation.group_id, registration.phoneE164, registration.displayName, pinHash],
        );
      } catch (error) {
        await client.query("ROLLBACK");
        const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
        if (code === "23505") {
          return reply.code(409).send(PHONE_TAKEN);
        }
        throw error;
      }

      await client.query(`UPDATE invitations SET used_at = now(), used_by = $1 WHERE id = $2`, [
        memberId,
        invitation.id,
      ]);
      await client.query("COMMIT");

      const user: AuthUser = {
        id: memberId,
        groupId: invitation.group_id,
        phoneE164: registration.phoneE164,
        displayName: registration.displayName,
        role: "member",
        status: "active",
      };
      await writeAudit(pool, memberId, "invitation_accepted");
      await openSession(pool, config, reply, user);
      return reply.code(201).send(await publicProfile(pool, user));
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // The transaction may already be closed.
      }
      throw error;
    } finally {
      client.release();
    }
  });

  app.get("/api/members", async (request, reply) => {
    const coach = await requireCoach(pool, config, request, reply);
    if (!coach) return;

    const members = await pool.query<MemberRow>(
      `SELECT u.id, u.display_name, u.status,
              COALESCE((
                SELECT count(*)::int
                  FROM habits h
                 WHERE h.user_id = u.id
                   AND h.status = 'pending'
              ), 0) AS pending_habit_count
         FROM users u
        WHERE u.group_id = $1
          AND u.role = 'member'
        ORDER BY u.display_name ASC, u.created_at ASC`,
      [coach.groupId],
    );
    return {
      members: members.rows.map((row) => ({
        id: row.id,
        displayName: row.display_name,
        status: row.status,
        pendingHabitCount: Number(row.pending_habit_count),
      })),
    };
  });

  app.post("/api/members/:id/pin-reset", async (request, reply) => {
    const coach = await requireCoach(pool, config, request, reply);
    if (!coach) return;

    const memberId = (request.params as { id: string }).id;
    const member = await pool.query<{ id: string; group_id: string; role: string; status: string }>(
      `SELECT id, group_id, role, status FROM users WHERE id = $1`,
      [memberId],
    );
    const row = member.rows[0];
    if (!row || row.group_id !== coach.groupId || row.role !== "member" || row.status !== "active") {
      return reply.code(404).send(NOT_FOUND);
    }

    const token = createInvitationToken();
    const tokenHash = hashInvitationToken(token, config.sessionSecret);
    const expiresAt = invitationExpiresAt();
    await pool.query(
      `INSERT INTO invitations (id, group_id, token_hash, created_by, target_user_id, expires_at, purpose)
       VALUES ($1, $2, $3, $4, $5, $6, 'pin_reset')`,
      [newId(), coach.groupId, tokenHash, coach.id, row.id, expiresAt.toISOString()],
    );
    await writeAudit(pool, coach.id, "pin_reset_invited");
    return reply.code(201).send({
      url: invitationUrl(config.publicOrigin, token),
      expiresAt: expiresAt.toISOString(),
    });
  });
}

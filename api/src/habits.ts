import type { FastifyInstance } from "fastify";
import type pg from "pg";
import type { AppConfig } from "./config.js";
import { requireUser, writeAudit, type AuthUser } from "./auth.js";
import {
  applyHabitAdjustment,
  habitAdjustmentFieldErrors,
  habitFieldErrors,
  validateHabit,
  type CurrentHabitValues,
} from "./habit.js";
import { newId } from "./session.js";

const FORBIDDEN = { error: "forbidden", message: "Action refusée" };
const NOT_FOUND = { error: "not_found", message: "Introuvable" };
const INVALID_HABIT = { error: "invalid_habit", message: "Habitude impossible. Vérifiez les champs." };
const HABIT_NOT_PENDING = { error: "habit_not_pending", message: "Cette habitude n'est plus en attente." };
const HABIT_NOT_REJECTED = { error: "habit_not_rejected", message: "Seule une habitude rejetée peut être supprimée." };
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type HabitRow = {
  id: string;
  user_id: string;
  domain: string;
  name: string;
  type: "quantity" | "time" | "boolean";
  target_value: string | number | null;
  unit: string | null;
  target_time: string | null;
  tolerance_minutes: number | null;
  repeat_mode: "daily" | "weekdays";
  weekdays: number[];
  status: "pending" | "active" | "rejected" | "archived";
};

type HabitOwnerRow = HabitRow & {
  group_id: string;
  role: "coach" | "member";
};

const HABIT_COLUMNS = `h.id, h.user_id, h.domain, h.name, h.type, h.target_value, h.unit, h.target_time,
            h.tolerance_minutes, h.repeat_mode, h.weekdays, h.status`;

async function requireMember(
  pool: pg.Pool,
  config: AppConfig,
  request: Parameters<typeof requireUser>[2],
  reply: Parameters<typeof requireUser>[3],
): Promise<AuthUser | null> {
  const user = await requireUser(pool, config, request, reply);
  if (!user) return null;
  if (user.role !== "member") {
    reply.code(403).send(FORBIDDEN);
    return null;
  }
  return user;
}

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

function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

function publicHabit(row: HabitRow) {
  return {
    id: row.id,
    domain: row.domain,
    name: row.name,
    type: row.type,
    targetValue: row.target_value === null ? null : Number(row.target_value),
    unit: row.unit,
    targetTime: row.target_time,
    toleranceMinutes: row.tolerance_minutes,
    repeatMode: row.repeat_mode,
    weekdays: row.weekdays,
    status: row.status,
  };
}

function currentValues(row: HabitRow): CurrentHabitValues {
  return {
    type: row.type,
    targetValue: row.target_value === null ? null : Number(row.target_value),
    unit: row.unit,
    targetTime: row.target_time,
    toleranceMinutes: row.tolerance_minutes,
  };
}

async function loadGroupMember(
  pool: pg.Pool,
  coach: AuthUser,
  memberId: string,
): Promise<{ id: string } | null> {
  if (!isUuid(memberId)) return null;
  const member = await pool.query<{ id: string; group_id: string; role: string; status: string }>(
    `SELECT id, group_id, role, status FROM users WHERE id = $1`,
    [memberId],
  );
  const row = member.rows[0];
  if (!row || row.group_id !== coach.groupId || row.role !== "member") {
    return null;
  }
  return { id: row.id };
}

async function loadHabitForCoach(
  pool: pg.Pool,
  coach: AuthUser,
  habitId: string,
): Promise<HabitOwnerRow | null> {
  if (!isUuid(habitId)) return null;
  const result = await pool.query<HabitOwnerRow>(
    `SELECT ${HABIT_COLUMNS}, u.group_id, u.role
       FROM habits h
       JOIN users u ON u.id = h.user_id
      WHERE h.id = $1`,
    [habitId],
  );
  const row = result.rows[0];
  if (!row || row.group_id !== coach.groupId || row.role !== "member") {
    return null;
  }
  return row;
}

export async function registerHabits(
  app: FastifyInstance,
  pool: pg.Pool,
  config: AppConfig,
): Promise<void> {
  app.get("/api/habits", async (request, reply) => {
    const member = await requireMember(pool, config, request, reply);
    if (!member) return;

    const habits = await pool.query<HabitRow>(
      `SELECT ${HABIT_COLUMNS}
         FROM habits h
        WHERE h.user_id = $1
        ORDER BY h.created_at ASC`,
      [member.id],
    );
    return { habits: habits.rows.map(publicHabit) };
  });

  app.post("/api/habits", async (request, reply) => {
    const member = await requireMember(pool, config, request, reply);
    if (!member) return;

    const body = (request.body ?? {}) as Record<string, unknown>;
    const fieldErrors = habitFieldErrors(body);
    const habit = validateHabit(body);
    if (!habit) {
      return reply.code(400).send({ ...INVALID_HABIT, fields: fieldErrors });
    }

    const id = newId();
    await pool.query(
      `INSERT INTO habits (
         id, user_id, domain, name, type, target_value, unit, target_time, tolerance_minutes,
         repeat_mode, weekdays, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending')`,
      [
        id,
        member.id,
        habit.domain,
        habit.name,
        habit.type,
        habit.targetValue,
        habit.unit,
        habit.targetTime,
        habit.toleranceMinutes,
        habit.repeatMode,
        habit.weekdays,
      ],
    );
    await writeAudit(pool, member.id, "habit_proposed");

    return reply.code(201).send(
      publicHabit({
        id,
        user_id: member.id,
        domain: habit.domain,
        name: habit.name,
        type: habit.type,
        target_value: habit.targetValue,
        unit: habit.unit,
        target_time: habit.targetTime,
        tolerance_minutes: habit.toleranceMinutes,
        repeat_mode: habit.repeatMode,
        weekdays: habit.weekdays,
        status: "pending",
      }),
    );
  });

  app.get("/api/members/:id/habits", async (request, reply) => {
    const coach = await requireCoach(pool, config, request, reply);
    if (!coach) return;

    const memberId = (request.params as { id: string }).id;
    const member = await loadGroupMember(pool, coach, memberId);
    if (!member) {
      return reply.code(404).send(NOT_FOUND);
    }

    const habits = await pool.query<HabitRow>(
      `SELECT ${HABIT_COLUMNS}
         FROM habits h
        WHERE h.user_id = $1
        ORDER BY h.created_at ASC`,
      [member.id],
    );
    return { habits: habits.rows.map(publicHabit) };
  });

  app.post("/api/habits/:id/validate", async (request, reply) => {
    const coach = await requireCoach(pool, config, request, reply);
    if (!coach) return;

    const habitId = (request.params as { id: string }).id;
    const habit = await loadHabitForCoach(pool, coach, habitId);
    if (!habit) {
      return reply.code(404).send(NOT_FOUND);
    }
    if (habit.status !== "pending") {
      return reply.code(409).send(HABIT_NOT_PENDING);
    }

    const body = (request.body ?? {}) as Record<string, unknown>;
    const current = currentValues(habit);
    const fieldErrors = habitAdjustmentFieldErrors(current, body);
    const adjusted = applyHabitAdjustment(current, body);
    if (!adjusted) {
      return reply.code(400).send({ ...INVALID_HABIT, fields: fieldErrors });
    }

    const updated = await pool.query<HabitRow>(
      `UPDATE habits
          SET target_value = $1,
              unit = $2,
              target_time = $3,
              tolerance_minutes = $4,
              status = 'active',
              validated_at = now(),
              validated_by = $5
        WHERE id = $6
          AND status = 'pending'
      RETURNING id, user_id, domain, name, type, target_value, unit, target_time,
                tolerance_minutes, repeat_mode, weekdays, status`,
      [
        adjusted.targetValue,
        adjusted.unit,
        adjusted.targetTime,
        adjusted.toleranceMinutes,
        coach.id,
        habit.id,
      ],
    );
    const row = updated.rows[0];
    if (!row) {
      return reply.code(409).send(HABIT_NOT_PENDING);
    }
    await writeAudit(pool, coach.id, "habit_validated");
    return publicHabit(row);
  });

  app.post("/api/habits/:id/reject", async (request, reply) => {
    const coach = await requireCoach(pool, config, request, reply);
    if (!coach) return;

    const habitId = (request.params as { id: string }).id;
    const habit = await loadHabitForCoach(pool, coach, habitId);
    if (!habit) {
      return reply.code(404).send(NOT_FOUND);
    }
    if (habit.status !== "pending") {
      return reply.code(409).send(HABIT_NOT_PENDING);
    }

    const updated = await pool.query<HabitRow>(
      `UPDATE habits
          SET status = 'rejected',
              validated_at = now(),
              validated_by = $1
        WHERE id = $2
          AND status = 'pending'
      RETURNING id, user_id, domain, name, type, target_value, unit, target_time,
                tolerance_minutes, repeat_mode, weekdays, status`,
      [coach.id, habit.id],
    );
    const row = updated.rows[0];
    if (!row) {
      return reply.code(409).send(HABIT_NOT_PENDING);
    }
    await writeAudit(pool, coach.id, "habit_rejected");
    return publicHabit(row);
  });

  app.delete("/api/habits/:id", async (request, reply) => {
    const member = await requireMember(pool, config, request, reply);
    if (!member) return;

    const habitId = (request.params as { id: string }).id;
    if (!isUuid(habitId)) {
      return reply.code(404).send(NOT_FOUND);
    }

    const found = await pool.query<HabitRow>(
      `SELECT ${HABIT_COLUMNS}
         FROM habits h
        WHERE h.id = $1`,
      [habitId],
    );
    const habit = found.rows[0];
    if (!habit || habit.user_id !== member.id) {
      return reply.code(404).send(NOT_FOUND);
    }
    if (habit.status !== "rejected") {
      return reply.code(409).send(HABIT_NOT_REJECTED);
    }

    await pool.query(`DELETE FROM habits WHERE id = $1 AND user_id = $2 AND status = 'rejected'`, [
      habit.id,
      member.id,
    ]);
    await writeAudit(pool, member.id, "habit_deleted");
    return reply.code(204).send();
  });
}

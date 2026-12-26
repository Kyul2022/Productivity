import type { FastifyInstance } from "fastify";
import type pg from "pg";
import type { AppConfig } from "./config.js";
import { requireUser, writeAudit, type AuthUser } from "./auth.js";
import { habitFieldErrors, validateHabit } from "./habit.js";
import { newId } from "./session.js";

const FORBIDDEN = { error: "forbidden", message: "Action refusée" };
const INVALID_HABIT = { error: "invalid_habit", message: "Habitude impossible. Vérifiez les champs." };

type HabitRow = {
  id: string;
  user_id: string;
  domain: string;
  name: string;
  type: "quantity" | "time" | "boolean";
  target_value: string | number | null;
  unit: string | null;
  target_time: string | null;
  repeat_mode: "daily" | "weekdays";
  weekdays: number[];
  status: "pending" | "active" | "rejected" | "archived";
};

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

function publicHabit(row: HabitRow) {
  return {
    id: row.id,
    domain: row.domain,
    name: row.name,
    type: row.type,
    targetValue: row.target_value === null ? null : Number(row.target_value),
    unit: row.unit,
    targetTime: row.target_time,
    repeatMode: row.repeat_mode,
    weekdays: row.weekdays,
    status: row.status,
  };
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
      `SELECT id, user_id, domain, name, type, target_value, unit, target_time, repeat_mode, weekdays, status
         FROM habits
        WHERE user_id = $1
        ORDER BY created_at ASC`,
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
        repeat_mode: habit.repeatMode,
        weekdays: habit.weekdays,
        status: "pending",
      }),
    );
  });
}

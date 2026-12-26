import type { FastifyInstance } from "fastify";
import type pg from "pg";
import type { AppConfig } from "./config.js";
import { requireUser, writeAudit, type AuthUser } from "./auth.js";
import {
  currentInstant,
  doualaCivilDate,
  doualaIsoWeekday,
  habitScheduledOn,
  isoWeekdayOfCivilDate,
} from "./clock.js";
import { entryFieldErrors, scoreEntry, validateEntry } from "./entry.js";
import type { HabitType } from "./habit.js";
import { canSubmitReport, punctualityForSubmit, reportScore } from "./punctuality.js";
import { newId } from "./session.js";
import { currentStreak, type StreakReport } from "./streak.js";

const FORBIDDEN = { error: "forbidden", message: "Action refusée" };
const NOT_FOUND = { error: "not_found", message: "Introuvable" };
const INVALID_ENTRY = { error: "invalid_entry", message: "Saisie impossible. Vérifiez les champs." };
const HABIT_NOT_ACTIVE = { error: "habit_not_active", message: "Cette habitude n'est pas active aujourd'hui." };
const REPORT_LOCKED = { error: "report_locked", message: "Ce bilan ne peut plus être modifié." };
const ALREADY_SUBMITTED = { error: "already_submitted", message: "Ce bilan a déjà été envoyé." };
const WRONG_REPORT_DATE = { error: "wrong_report_date", message: "Seul le bilan du jour peut être envoyé." };
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CIVIL_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

type HabitRow = {
  id: string;
  user_id: string;
  domain: string;
  name: string;
  type: HabitType;
  target_value: string | number | null;
  unit: string | null;
  target_time: string | null;
  tolerance_minutes: number | null;
  repeat_mode: "daily" | "weekdays";
  weekdays: number[];
  status: "pending" | "active" | "rejected" | "archived";
};

type ReportRow = {
  id: string;
  user_id: string;
  report_date: string | Date;
  status: "draft" | "submitted" | "caught_up";
  submitted_at: Date | string | null;
  punctuality: "on_time" | "late" | "missed" | null;
  score: number | null;
};

type EntryRow = {
  habit_id: string;
  quantity_value: string | number | null;
  time_value: string | null;
  boolean_value: boolean | null;
  color: "green" | "orange" | "red";
  points: string | number;
};

function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

function asDateString(value: string | Date): string {
  if (typeof value === "string") return value.slice(0, 10);
  return value.toISOString().slice(0, 10);
}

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

async function loadGroupMember(
  pool: pg.Pool,
  coach: AuthUser,
  memberId: string,
): Promise<{ id: string; display_name: string } | null> {
  if (!isUuid(memberId)) return null;
  const member = await pool.query<{
    id: string;
    display_name: string;
    group_id: string;
    role: string;
  }>(`SELECT id, display_name, group_id, role FROM users WHERE id = $1`, [memberId]);
  const row = member.rows[0];
  if (!row || row.group_id !== coach.groupId || row.role !== "member") {
    return null;
  }
  return { id: row.id, display_name: row.display_name };
}

function isCivilDate(value: string): boolean {
  if (!CIVIL_DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

async function loadTodayReport(pool: pg.Pool, userId: string, reportDate: string): Promise<ReportRow> {
  const existing = await pool.query<ReportRow>(
    `SELECT id, user_id, report_date::text AS report_date, status, submitted_at, punctuality, score
       FROM daily_reports
      WHERE user_id = $1 AND report_date = $2`,
    [userId, reportDate],
  );
  if (existing.rows[0]) return existing.rows[0];

  const id = newId();
  try {
    const created = await pool.query<ReportRow>(
      `INSERT INTO daily_reports (id, user_id, report_date, status)
       VALUES ($1, $2, $3, 'draft')
       RETURNING id, user_id, report_date::text AS report_date, status, submitted_at, punctuality, score`,
      [id, userId, reportDate],
    );
    return created.rows[0];
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
    if (code !== "23505") throw error;
    const raced = await pool.query<ReportRow>(
      `SELECT id, user_id, report_date::text AS report_date, status, submitted_at, punctuality, score
         FROM daily_reports
        WHERE user_id = $1 AND report_date = $2`,
      [userId, reportDate],
    );
    return raced.rows[0];
  }
}

function publicSubmittedAt(value: Date | string | null): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function publicReport(report: ReportRow, habits: unknown[]) {
  return {
    reportDate: asDateString(report.report_date),
    status: report.status,
    submittedAt: publicSubmittedAt(report.submitted_at),
    punctuality: report.punctuality,
    score: report.status === "draft" ? null : report.score,
    habits,
  };
}

async function loadExistingReport(pool: pg.Pool, userId: string, reportDate: string): Promise<ReportRow | null> {
  const existing = await pool.query<ReportRow>(
    `SELECT id, user_id, report_date::text AS report_date, status, submitted_at, punctuality, score
       FROM daily_reports
      WHERE user_id = $1 AND report_date = $2`,
    [userId, reportDate],
  );
  return existing.rows[0] ?? null;
}

async function loadScheduledHabits(pool: pg.Pool, userId: string, reportDate: string): Promise<HabitRow[]> {
  const weekday = isoWeekdayOfCivilDate(reportDate);
  const habits = await pool.query<HabitRow>(
    `SELECT id, user_id, domain, name, type, target_value, unit, target_time,
            tolerance_minutes, repeat_mode, weekdays, status
       FROM habits
      WHERE user_id = $1 AND status = 'active'
      ORDER BY created_at ASC`,
    [userId],
  );
  return habits.rows.filter((habit) =>
    habitScheduledOn({ repeatMode: habit.repeat_mode, weekdays: habit.weekdays }, weekday),
  );
}

async function loadReportHabits(pool: pg.Pool, userId: string, reportDate: string, report: ReportRow | null) {
  const scheduled = await loadScheduledHabits(pool, userId, reportDate);
  const entries = report
    ? await pool.query<EntryRow>(
        `SELECT habit_id, quantity_value, time_value, boolean_value, color, points
           FROM habit_entries
          WHERE report_id = $1`,
        [report.id],
      )
    : { rows: [] as EntryRow[] };
  const byHabit = new Map(entries.rows.map((row) => [row.habit_id, row]));
  return scheduled.map((habit) => {
    const entry = byHabit.get(habit.id);
    return {
      id: habit.id,
      domain: habit.domain,
      name: habit.name,
      type: habit.type,
      targetValue: habit.target_value === null ? null : Number(habit.target_value),
      unit: habit.unit,
      targetTime: habit.target_time,
      toleranceMinutes: habit.tolerance_minutes,
      entry: entry ? publicEntry(entry) : null,
    };
  });
}

async function loadStreakReports(pool: pg.Pool, userId: string): Promise<StreakReport[]> {
  const rows = await pool.query<{
    report_date: string;
    status: StreakReport["status"];
    punctuality: StreakReport["punctuality"];
  }>(
    `SELECT report_date::text AS report_date, status, punctuality
       FROM daily_reports
      WHERE user_id = $1`,
    [userId],
  );
  return rows.rows.map((row) => ({
    reportDate: row.report_date,
    status: row.status,
    punctuality: row.punctuality,
  }));
}

async function scorePayload(pool: pg.Pool, userId: string, today: string) {
  const report = await loadExistingReport(pool, userId, today);
  const streak = currentStreak(await loadStreakReports(pool, userId), today);
  return {
    reportDate: today,
    status: report?.status ?? "draft",
    score: report && report.status !== "draft" ? report.score : null,
    streak,
  };
}

function emptyDraftReport(reportDate: string) {
  return {
    reportDate,
    status: "draft" as const,
    submittedAt: null,
    punctuality: null,
    score: null,
  };
}

function clientReportDate(body: Record<string, unknown>): string | null {
  const raw = body.reportDate ?? body.report_date ?? body.date;
  if (typeof raw !== "string" || !CIVIL_DATE_PATTERN.test(raw)) return null;
  return raw;
}

function publicEntry(row: EntryRow) {
  return {
    quantityValue: row.quantity_value === null ? null : Number(row.quantity_value),
    timeValue: row.time_value,
    booleanValue: row.boolean_value,
    color: row.color,
    points: Number(row.points),
  };
}

export async function registerReports(
  app: FastifyInstance,
  pool: pg.Pool,
  config: AppConfig,
): Promise<void> {
  app.get("/api/reports/today", async (request, reply) => {
    const member = await requireMember(pool, config, request, reply);
    if (!member) return;

    const instant = currentInstant(config, request);
    const reportDate = doualaCivilDate(instant);
    const weekday = doualaIsoWeekday(instant);
    const report = await loadTodayReport(pool, member.id, reportDate);

    const habits = await pool.query<HabitRow>(
      `SELECT id, user_id, domain, name, type, target_value, unit, target_time,
              tolerance_minutes, repeat_mode, weekdays, status
         FROM habits
        WHERE user_id = $1 AND status = 'active'
        ORDER BY created_at ASC`,
      [member.id],
    );
    const scheduled = habits.rows.filter((habit) =>
      habitScheduledOn({ repeatMode: habit.repeat_mode, weekdays: habit.weekdays }, weekday),
    );

    const entries = await pool.query<EntryRow>(
      `SELECT habit_id, quantity_value, time_value, boolean_value, color, points
         FROM habit_entries
        WHERE report_id = $1`,
      [report.id],
    );
    const byHabit = new Map(entries.rows.map((row) => [row.habit_id, row]));

    return publicReport(
      report,
      scheduled.map((habit) => {
        const entry = byHabit.get(habit.id);
        return {
          id: habit.id,
          domain: habit.domain,
          name: habit.name,
          type: habit.type,
          targetValue: habit.target_value === null ? null : Number(habit.target_value),
          unit: habit.unit,
          targetTime: habit.target_time,
          toleranceMinutes: habit.tolerance_minutes,
          entry: entry ? publicEntry(entry) : null,
        };
      }),
    );
  });

  app.put("/api/reports/today/entries/:habitId", async (request, reply) => {
    const member = await requireMember(pool, config, request, reply);
    if (!member) return;

    const habitId = (request.params as { habitId: string }).habitId;
    if (!isUuid(habitId)) {
      return reply.code(404).send(NOT_FOUND);
    }

    const instant = currentInstant(config, request);
    const reportDate = doualaCivilDate(instant);
    const weekday = doualaIsoWeekday(instant);

    const found = await pool.query<HabitRow>(
      `SELECT id, user_id, domain, name, type, target_value, unit, target_time,
              tolerance_minutes, repeat_mode, weekdays, status
         FROM habits
        WHERE id = $1`,
      [habitId],
    );
    const habit = found.rows[0];
    if (!habit || habit.user_id !== member.id) {
      return reply.code(404).send(NOT_FOUND);
    }
    if (
      habit.status !== "active" ||
      !habitScheduledOn({ repeatMode: habit.repeat_mode, weekdays: habit.weekdays }, weekday)
    ) {
      return reply.code(409).send(HABIT_NOT_ACTIVE);
    }

    const report = await loadTodayReport(pool, member.id, reportDate);
    if (report.status !== "draft") {
      return reply.code(409).send(REPORT_LOCKED);
    }

    const body = (request.body ?? {}) as Record<string, unknown>;
    const fieldErrors = entryFieldErrors(habit.type, body);
    const entry = validateEntry(habit.type, body);
    if (!entry) {
      return reply.code(400).send({ ...INVALID_ENTRY, fields: fieldErrors });
    }

    const scored = scoreEntry(
      {
        type: habit.type,
        targetValue: habit.target_value === null ? null : Number(habit.target_value),
        targetTime: habit.target_time,
        toleranceMinutes: habit.tolerance_minutes,
      },
      entry,
    );

    const saved = await pool.query<EntryRow>(
      `INSERT INTO habit_entries (
         id, report_id, habit_id, quantity_value, time_value, boolean_value, color, points
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (report_id, habit_id) DO UPDATE
         SET quantity_value = EXCLUDED.quantity_value,
             time_value = EXCLUDED.time_value,
             boolean_value = EXCLUDED.boolean_value,
             color = EXCLUDED.color,
             points = EXCLUDED.points
       RETURNING habit_id, quantity_value, time_value, boolean_value, color, points`,
      [
        newId(),
        report.id,
        habit.id,
        entry.quantityValue,
        entry.timeValue,
        entry.booleanValue,
        scored.color,
        scored.points,
      ],
    );

    await pool.query(`UPDATE daily_reports SET updated_at = now() WHERE id = $1`, [report.id]);
    return publicEntry(saved.rows[0]);
  });

  app.post("/api/reports/today/submit", async (request, reply) => {
    const member = await requireMember(pool, config, request, reply);
    if (!member) return;

    const instant = currentInstant(config, request);
    const reportDate = doualaCivilDate(instant);
    const weekday = doualaIsoWeekday(instant);
    const body = (request.body ?? {}) as Record<string, unknown>;
    const forcedDate = clientReportDate(body);
    if (forcedDate && forcedDate !== reportDate) {
      return reply.code(409).send(WRONG_REPORT_DATE);
    }

    const report = await loadTodayReport(pool, member.id, reportDate);
    if (!canSubmitReport(report.status)) {
      return reply.code(409).send(ALREADY_SUBMITTED);
    }

    const habits = await pool.query<HabitRow>(
      `SELECT id, user_id, domain, name, type, target_value, unit, target_time,
              tolerance_minutes, repeat_mode, weekdays, status
         FROM habits
        WHERE user_id = $1 AND status = 'active'
        ORDER BY created_at ASC`,
      [member.id],
    );
    const scheduled = habits.rows.filter((habit) =>
      habitScheduledOn({ repeatMode: habit.repeat_mode, weekdays: habit.weekdays }, weekday),
    );
    const entries = await pool.query<EntryRow>(
      `SELECT habit_id, quantity_value, time_value, boolean_value, color, points
         FROM habit_entries
        WHERE report_id = $1`,
      [report.id],
    );
    const byHabit = new Map(entries.rows.map((row) => [row.habit_id, row]));
    const points = scheduled.map((habit) => {
      const entry = byHabit.get(habit.id);
      return entry ? Number(entry.points) : 0;
    });
    const punctuality = punctualityForSubmit(reportDate, instant);
    const score = reportScore(points, scheduled.length);

    const updated = await pool.query<ReportRow>(
      `UPDATE daily_reports
          SET status = 'submitted',
              submitted_at = $2,
              punctuality = $3,
              score = $4,
              updated_at = now()
        WHERE id = $1 AND status = 'draft'
        RETURNING id, user_id, report_date::text AS report_date, status, submitted_at, punctuality, score`,
      [report.id, instant.toISOString(), punctuality, score],
    );
    if (!updated.rows[0]) {
      return reply.code(409).send(ALREADY_SUBMITTED);
    }

    await writeAudit(pool, member.id, "report_submit");
    return publicReport(
      updated.rows[0],
      scheduled.map((habit) => {
        const entry = byHabit.get(habit.id);
        return {
          id: habit.id,
          domain: habit.domain,
          name: habit.name,
          type: habit.type,
          targetValue: habit.target_value === null ? null : Number(habit.target_value),
          unit: habit.unit,
          targetTime: habit.target_time,
          toleranceMinutes: habit.tolerance_minutes,
          entry: entry ? publicEntry(entry) : null,
        };
      }),
    );
  });

  app.get("/api/me/score", async (request, reply) => {
    const member = await requireMember(pool, config, request, reply);
    if (!member) return;
    const today = doualaCivilDate(currentInstant(config, request));
    return scorePayload(pool, member.id, today);
  });

  app.get("/api/members/:id/score", async (request, reply) => {
    const coach = await requireCoach(pool, config, request, reply);
    if (!coach) return;
    const member = await loadGroupMember(pool, coach, (request.params as { id: string }).id);
    if (!member) {
      return reply.code(404).send(NOT_FOUND);
    }
    const today = doualaCivilDate(currentInstant(config, request));
    return {
      member: { id: member.id, displayName: member.display_name },
      ...(await scorePayload(pool, member.id, today)),
    };
  });

  async function sendMemberReport(
    reply: Parameters<typeof requireUser>[3],
    userId: string,
    reportDate: string,
    today: string,
  ) {
    if (!isCivilDate(reportDate) || reportDate > today) {
      return reply.code(404).send(NOT_FOUND);
    }
    const report = await loadExistingReport(pool, userId, reportDate);
    const habits = await loadReportHabits(pool, userId, reportDate, report);
    if (!report) {
      return { ...emptyDraftReport(reportDate), habits };
    }
    return publicReport(report, habits);
  }

  app.get("/api/reports/:date", async (request, reply) => {
    const member = await requireMember(pool, config, request, reply);
    if (!member) return;
    const dateParam = (request.params as { date: string }).date;
    const today = doualaCivilDate(currentInstant(config, request));
    const reportDate = dateParam === "today" ? today : dateParam;
    return sendMemberReport(reply, member.id, reportDate, today);
  });

  app.get("/api/members/:id/reports/:date", async (request, reply) => {
    const coach = await requireCoach(pool, config, request, reply);
    if (!coach) return;
    const params = request.params as { id: string; date: string };
    const member = await loadGroupMember(pool, coach, params.id);
    if (!member) {
      return reply.code(404).send(NOT_FOUND);
    }
    const today = doualaCivilDate(currentInstant(config, request));
    const reportDate = params.date === "today" ? today : params.date;
    const detail = await sendMemberReport(reply, member.id, reportDate, today);
    if (reply.sent) return;
    return {
      member: { id: member.id, displayName: member.display_name },
      ...(detail as Record<string, unknown>),
    };
  });
}

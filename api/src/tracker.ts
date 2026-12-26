import type { FastifyInstance } from "fastify";
import type pg from "pg";
import type { AppConfig } from "./config.js";
import { requireUser } from "./auth.js";

const FORBIDDEN = { error: "forbidden", message: "Action refusée" };
import {
  addCivilDays,
  currentInstant,
  doualaCivilDate,
  mondayOfCivilDate,
  weekDates,
} from "./clock.js";
import { trackerPunctuality, type Punctuality } from "./punctuality.js";

const INVALID_WEEK = { error: "invalid_week", message: "Semaine invalide." };
const CIVIL_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

type MemberRow = {
  id: string;
  display_name: string;
  created_at: Date | string;
};

type ReportRow = {
  user_id: string;
  report_date: string;
  status: "draft" | "submitted" | "caught_up";
  submitted_at: Date | string | null;
  punctuality: Punctuality | null;
};

function isCivilDate(value: string): boolean {
  if (!CIVIL_DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

function asInstant(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function submittedInstant(report: ReportRow | undefined): Date | null {
  if (!report || report.status === "draft" || !report.submitted_at) return null;
  return asInstant(report.submitted_at);
}

export async function registerTracker(
  app: FastifyInstance,
  pool: pg.Pool,
  config: AppConfig,
): Promise<void> {
  app.get("/api/tracker", async (request, reply) => {
    const user = await requireUser(pool, config, request, reply);
    if (!user) return;
    if (user.role !== "coach") {
      return reply.code(403).send(FORBIDDEN);
    }

    const instant = currentInstant(config, request);
    const today = doualaCivilDate(instant);
    const currentMonday = mondayOfCivilDate(today);

    const group = await pool.query<{ created_at: Date | string }>(
      `SELECT created_at FROM groups WHERE id = $1`,
      [user.groupId],
    );
    if (!group.rows[0]) {
      return reply.code(404).send({ error: "not_found", message: "Introuvable" });
    }
    const firstMonday = mondayOfCivilDate(doualaCivilDate(asInstant(group.rows[0].created_at)));

    const rawWeek = (request.query as { week?: unknown }).week;
    let weekMonday = currentMonday;
    if (rawWeek !== undefined) {
      if (typeof rawWeek !== "string" || !isCivilDate(rawWeek)) {
        return reply.code(400).send(INVALID_WEEK);
      }
      weekMonday = mondayOfCivilDate(rawWeek);
    }

    if (weekMonday > currentMonday || weekMonday < firstMonday) {
      return reply.code(400).send(INVALID_WEEK);
    }

    const days = weekDates(weekMonday);
    const members = await pool.query<MemberRow>(
      `SELECT id, display_name, created_at
         FROM users
        WHERE group_id = $1
          AND role = 'member'
          AND status = 'active'
        ORDER BY display_name ASC, created_at ASC`,
      [user.groupId],
    );

    const memberIds = members.rows.map((row) => row.id);
    const reports =
      memberIds.length === 0
        ? { rows: [] as ReportRow[] }
        : await pool.query<ReportRow>(
            `SELECT user_id, report_date::text AS report_date, status, submitted_at, punctuality
               FROM daily_reports
              WHERE user_id = ANY($1::uuid[])
                AND report_date >= $2
                AND report_date <= $3`,
            [memberIds, days[0], days[6]],
          );

    const reportsByMember = new Map<string, Map<string, ReportRow>>();
    for (const row of reports.rows) {
      const byDate = reportsByMember.get(row.user_id) ?? new Map<string, ReportRow>();
      byDate.set(row.report_date, row);
      reportsByMember.set(row.user_id, byDate);
    }

    const previousMonday = addCivilDays(weekMonday, -7);
    const nextMonday = addCivilDays(weekMonday, 7);

    return {
      today,
      weekStart: weekMonday,
      weekEnd: days[6],
      previousWeek: previousMonday < firstMonday ? null : previousMonday,
      nextWeek: nextMonday > currentMonday ? null : nextMonday,
      firstWeek: firstMonday,
      currentWeek: currentMonday,
      days,
      members: members.rows.map((member) => {
        const joinedOn = doualaCivilDate(asInstant(member.created_at));
        const byDate = reportsByMember.get(member.id);
        return {
          id: member.id,
          displayName: member.display_name,
          joinedOn,
          badges: days.map((date) => {
            if (date < joinedOn) {
              return { date, punctuality: null };
            }
            const report = byDate?.get(date);
            const submittedAt = submittedInstant(report);
            const punctuality =
              report?.status !== "draft" && report?.punctuality
                ? report.punctuality
                : trackerPunctuality(date, instant, submittedAt);
            return { date, punctuality };
          }),
        };
      }),
    };
  });
}

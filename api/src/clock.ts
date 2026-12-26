import type { FastifyRequest } from "fastify";
import type { AppConfig } from "./config.js";

export const RULES_TIME_ZONE = "Africa/Douala";
const DOUALA_OFFSET_MS = 60 * 60 * 1000;
const TEST_NOW_HEADER = "x-achieve-now";

function parseInstant(value: unknown): Date | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function currentInstant(
  config: Pick<AppConfig, "envName">,
  request?: Pick<FastifyRequest, "headers">,
): Date {
  if (config.envName === "test") {
    const fromHeader = parseInstant(request?.headers[TEST_NOW_HEADER]);
    if (fromHeader) return fromHeader;
    const fromEnv = parseInstant(process.env.ACHIEVE_NOW);
    if (fromEnv) return fromEnv;
  }
  return new Date();
}

function doualaShift(instant: Date): Date {
  return new Date(instant.getTime() + DOUALA_OFFSET_MS);
}

export function doualaCivilDate(instant: Date): string {
  const shifted = doualaShift(instant);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function doualaIsoWeekday(instant: Date): number {
  const day = doualaShift(instant).getUTCDay();
  return day === 0 ? 7 : day;
}

export function doualaMinutesOfDay(instant: Date): number {
  const shifted = doualaShift(instant);
  return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
}

export function addCivilDays(civilDate: string, days: number): string {
  const [year, month, day] = civilDate.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  const nextYear = shifted.getUTCFullYear();
  const nextMonth = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const nextDay = String(shifted.getUTCDate()).padStart(2, "0");
  return `${nextYear}-${nextMonth}-${nextDay}`;
}

export function isoWeekdayOfCivilDate(civilDate: string): number {
  const [year, month, day] = civilDate.split("-").map(Number);
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return utcDay === 0 ? 7 : utcDay;
}

export function mondayOfCivilDate(civilDate: string): string {
  return addCivilDays(civilDate, 1 - isoWeekdayOfCivilDate(civilDate));
}

export function weekDates(monday: string): string[] {
  return [0, 1, 2, 3, 4, 5, 6].map((offset) => addCivilDays(monday, offset));
}

export function habitScheduledOn(
  habit: { repeatMode: "daily" | "weekdays"; weekdays: number[] },
  isoWeekday: number,
): boolean {
  if (habit.repeatMode === "daily") return true;
  return habit.weekdays.includes(isoWeekday);
}

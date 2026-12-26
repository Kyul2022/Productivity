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

export function habitScheduledOn(
  habit: { repeatMode: "daily" | "weekdays"; weekdays: number[] },
  isoWeekday: number,
): boolean {
  if (habit.repeatMode === "daily") return true;
  return habit.weekdays.includes(isoWeekday);
}

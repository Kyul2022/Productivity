import {
  addCivilDays,
  doualaCivilDate,
  doualaMinutesOfDay,
  isoWeekdayOfCivilDate,
} from "./clock.js";

export type Punctuality = "on_time" | "late" | "missed";
export type ReportStatus = "draft" | "submitted" | "caught_up";

const ON_TIME_UNTIL_MINUTES = 9 * 60;

export function canSubmitReport(status: ReportStatus): boolean {
  return status === "draft";
}

export function punctualityForSubmit(reportDate: string, submittedAt: Date): Punctuality {
  const submittedDate = doualaCivilDate(submittedAt);
  const weekday = isoWeekdayOfCivilDate(reportDate);

  // Saturday and Sunday reports become missed when their week ends (Monday 00:00 Douala).
  if (weekday === 6 || weekday === 7) {
    const weekEndMonday = addCivilDays(reportDate, weekday === 6 ? 2 : 1);
    if (submittedDate >= weekEndMonday) return "missed";
  }

  const nextDay = addCivilDays(reportDate, 1);
  const dayAfter = addCivilDays(reportDate, 2);

  if (submittedDate < nextDay) return "on_time";
  if (submittedDate === nextDay) {
    return doualaMinutesOfDay(submittedAt) < ON_TIME_UNTIL_MINUTES ? "on_time" : "late";
  }
  if (submittedDate >= dayAfter) return "missed";
  return "missed";
}

export function reportScore(points: number[], habitCount: number): number {
  if (habitCount <= 0) return 0;
  const total = points.reduce((sum, value) => sum + value, 0);
  return Math.round((total / habitCount) * 100);
}

export function trackerPunctuality(
  reportDate: string,
  now: Date,
  submittedAt: Date | null,
): Punctuality | null {
  if (submittedAt) {
    return punctualityForSubmit(reportDate, submittedAt);
  }

  const today = doualaCivilDate(now);
  if (reportDate > today) return null;

  const ifSentNow = punctualityForSubmit(reportDate, now);
  if (ifSentNow === "on_time") return null;
  return ifSentNow;
}

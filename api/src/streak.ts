import { addCivilDays } from "./clock.js";
import type { Punctuality, ReportStatus } from "./punctuality.js";

export type StreakReport = {
  reportDate: string;
  status: ReportStatus;
  punctuality: Punctuality | null;
};

function countsTowardStreak(report: StreakReport | undefined): boolean {
  return Boolean(
    report &&
      (report.status === "submitted" || report.status === "caught_up") &&
      report.punctuality === "on_time",
  );
}

export function currentStreak(reports: StreakReport[], today: string): number {
  const byDate = new Map(reports.map((report) => [report.reportDate, report]));
  const todayReport = byDate.get(today);
  let cursor = today;

  if (todayReport && (todayReport.status === "submitted" || todayReport.status === "caught_up")) {
    if (!countsTowardStreak(todayReport)) return 0;
  } else {
    cursor = addCivilDays(today, -1);
  }

  let streak = 0;
  while (countsTowardStreak(byDate.get(cursor))) {
    streak += 1;
    cursor = addCivilDays(cursor, -1);
  }
  return streak;
}

import { describe, expect, it } from "vitest";
import {
  applyHabitAdjustment,
  DEFAULT_TIME_TOLERANCE_MINUTES,
  habitsForChecklist,
  isChecklistHabit,
  parseToleranceMinutes,
  resolveTimeTolerance,
  validateHabit,
} from "../../src/habit.js";

describe("U04 unit", () => {
  it("U04-U1 uses a 30 minute tolerance when a time habit has none", () => {
    expect(DEFAULT_TIME_TOLERANCE_MINUTES).toBe(30);
    expect(resolveTimeTolerance(undefined)).toBe(30);
    expect(resolveTimeTolerance(null)).toBe(30);
    expect(
      validateHabit({
        domain: "Sommeil",
        name: "Coucher",
        type: "time",
        targetTime: "23:00",
      })?.toleranceMinutes,
    ).toBe(30);

    const adjusted = applyHabitAdjustment(
      {
        type: "time",
        targetValue: null,
        unit: null,
        targetTime: "23:00",
        toleranceMinutes: null,
      },
      {},
    );
    expect(adjusted?.toleranceMinutes).toBe(30);
    expect(parseToleranceMinutes(-1)).toBeNull();
    expect(resolveTimeTolerance(-5)).toBeNull();
  });

  it("U04-U2 keeps only active habits in the checklist", () => {
    expect(isChecklistHabit("active")).toBe(true);
    expect(isChecklistHabit("pending")).toBe(false);
    expect(isChecklistHabit("rejected")).toBe(false);
    expect(isChecklistHabit("archived")).toBe(false);

    const checklist = habitsForChecklist([
      { id: "1", status: "pending" },
      { id: "2", status: "active" },
      { id: "3", status: "rejected" },
      { id: "4", status: "archived" },
    ]);
    expect(checklist.map((habit) => habit.id)).toEqual(["2"]);
  });
});

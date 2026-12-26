import { describe, expect, it } from "vitest";
import {
  isHabitType,
  isValidTargetTime,
  normalizeWeekdays,
  parsePositiveNumber,
  validateHabit,
} from "../../src/habit.js";

describe("U03 unit", () => {
  it("U03-U1 accepts quantity, time and boolean, and refuses any other type", () => {
    expect(isHabitType("quantity")).toBe(true);
    expect(isHabitType("time")).toBe(true);
    expect(isHabitType("boolean")).toBe(true);
    expect(isHabitType("score")).toBe(false);
    expect(isHabitType("")).toBe(false);

    expect(
      validateHabit({
        domain: "Sport",
        name: "Pompes",
        type: "quantity",
        targetValue: 10,
        unit: "répétitions",
      })?.type,
    ).toBe("quantity");
    expect(
      validateHabit({
        domain: "Sommeil",
        name: "Coucher",
        type: "time",
        targetTime: "23:00",
      })?.type,
    ).toBe("time");
    expect(
      validateHabit({
        domain: "Foi",
        name: "Prière",
        type: "boolean",
      })?.type,
    ).toBe("boolean");
    expect(
      validateHabit({
        domain: "Sport",
        name: "Pompes",
        type: "score",
        targetValue: 10,
        unit: "répétitions",
      }),
    ).toBeNull();
  });

  it("U03-U2 requires a quantity greater than zero and a HH:MM time", () => {
    expect(parsePositiveNumber(10)).toBe(10);
    expect(parsePositiveNumber("4.5")).toBe(4.5);
    expect(parsePositiveNumber(0)).toBeNull();
    expect(parsePositiveNumber(-3)).toBeNull();
    expect(isValidTargetTime("23:00")).toBe(true);
    expect(isValidTargetTime("00:30")).toBe(true);
    expect(isValidTargetTime("25:99")).toBe(false);
    expect(isValidTargetTime("9:00")).toBe(false);

    expect(
      validateHabit({
        domain: "Sport",
        name: "Pompes",
        type: "quantity",
        targetValue: 0,
        unit: "répétitions",
      }),
    ).toBeNull();
    expect(
      validateHabit({
        domain: "Sommeil",
        name: "Coucher",
        type: "time",
        targetTime: "25:99",
      }),
    ).toBeNull();
  });

  it("U03-U3 accepts daily habits and refuses weekdays without at least one valid day", () => {
    expect(
      validateHabit({
        domain: "Santé",
        name: "Boire de l'eau",
        type: "quantity",
        targetValue: 1,
        unit: "litre",
        repeatMode: "daily",
      })?.weekdays,
    ).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(normalizeWeekdays([1, 2, 3, 4, 5])).toEqual([1, 2, 3, 4, 5]);
    expect(normalizeWeekdays([])).toBeNull();
    expect(normalizeWeekdays([0, 8])).toBeNull();
    expect(
      validateHabit({
        domain: "Famille",
        name: "Laisser les enfants à l'école",
        type: "boolean",
        repeatMode: "weekdays",
        weekdays: [],
      }),
    ).toBeNull();
    expect(
      validateHabit({
        domain: "Famille",
        name: "Laisser les enfants à l'école",
        type: "boolean",
        repeatMode: "weekdays",
        weekdays: [1, 2, 3, 4, 5],
      })?.weekdays,
    ).toEqual([1, 2, 3, 4, 5]);
  });
});

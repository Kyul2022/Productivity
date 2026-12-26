import { describe, expect, it } from "vitest";
import { currentInstant, doualaCivilDate, doualaIsoWeekday } from "../../src/clock.js";
import {
  parseBooleanEntry,
  parseQuantityEntry,
  scoreBoolean,
  scoreQuantity,
  scoreTime,
  validateEntry,
} from "../../src/entry.js";

describe("U05 unit", () => {
  it("U05-U1 scores quantity as green, orange or red", () => {
    expect(scoreQuantity(10, 10)).toEqual({ color: "green", points: 1 });
    expect(scoreQuantity(4, 10)).toEqual({ color: "orange", points: 0.4 });
    expect(scoreQuantity(0, 10)).toEqual({ color: "red", points: 0 });
    expect(scoreQuantity(12, 10)).toEqual({ color: "green", points: 1 });
  });

  it("U05-U2 scores a 23:00 bedtime with 30 minutes of tolerance", () => {
    expect(scoreTime("23:00", "23:00", 30)).toEqual({ color: "green", points: 1 });
    expect(scoreTime("23:20", "23:00", 30)).toEqual({ color: "orange", points: 0.5 });
    expect(scoreTime("23:31", "23:00", 30)).toEqual({ color: "red", points: 0 });
    expect(scoreTime("00:30", "23:00", 30)).toEqual({ color: "red", points: 0 });
  });

  it("U05-U3 scores yes as green and no as red", () => {
    expect(scoreBoolean(true)).toEqual({ color: "green", points: 1 });
    expect(scoreBoolean(false)).toEqual({ color: "red", points: 0 });
  });

  it("U05-U4 ignores a client color and keeps server validation", () => {
    expect(
      validateEntry("quantity", { quantityValue: 4, color: "green", points: 1 }),
    ).toEqual({ quantityValue: 4, timeValue: null, booleanValue: null });
    expect(scoreQuantity(4, 10).color).toBe("orange");
    expect(parseQuantityEntry(-1)).toBeNull();
    expect(parseBooleanEntry("peut-être")).toBeNull();
    expect(validateEntry("time", { timeValue: "25:99" })).toBeNull();
  });
});

describe("clock", () => {
  it("uses the Douala civil day, including around midnight", () => {
    expect(doualaCivilDate(new Date("2026-12-26T22:59:00.000Z"))).toBe("2026-12-26");
    expect(doualaCivilDate(new Date("2026-12-26T23:00:00.000Z"))).toBe("2026-12-27");
    expect(doualaIsoWeekday(new Date("2026-12-26T12:00:00.000Z"))).toBe(6);
  });

  it("ignores a client clock outside the test environment", () => {
    const before = Date.now();
    const instant = currentInstant(
      { envName: "prod" },
      { headers: { "x-achieve-now": "2020-01-01T00:00:00.000Z" } },
    );
    const after = Date.now();
    expect(instant.getTime()).toBeGreaterThanOrEqual(before);
    expect(instant.getTime()).toBeLessThanOrEqual(after);
  });
});

import { describe, expect, it } from "vitest";
import { canSubmitReport, punctualityForSubmit, reportScore } from "../../src/punctuality.js";

describe("U06 unit", () => {
  it("U06-U1 marks a Wednesday report sent at 08:59 Douala the next day as on time", () => {
    expect(punctualityForSubmit("2026-12-23", new Date("2026-12-24T07:59:00.000Z"))).toBe("on_time");
  });

  it("U06-U2 marks a Wednesday report sent at 09:00 Douala the next day as late", () => {
    expect(punctualityForSubmit("2026-12-23", new Date("2026-12-24T08:00:00.000Z"))).toBe("late");
  });

  it("U06-U3 marks a Wednesday report sent at 23:59 Douala the next day as late", () => {
    expect(punctualityForSubmit("2026-12-23", new Date("2026-12-24T22:59:00.000Z"))).toBe("late");
  });

  it("U06-U4 marks a Wednesday report sent at 00:00 Douala two days later as missed", () => {
    expect(punctualityForSubmit("2026-12-23", new Date("2026-12-24T23:00:00.000Z"))).toBe("missed");
  });

  it("U06-U5 refuses a second submit once the report is no longer a draft", () => {
    expect(canSubmitReport("draft")).toBe(true);
    expect(canSubmitReport("submitted")).toBe(false);
    expect(canSubmitReport("caught_up")).toBe(false);
  });

  it("keeps a Sunday report on time during Sunday and missed from Monday 00:00 Douala", () => {
    expect(punctualityForSubmit("2026-12-27", new Date("2026-12-27T22:59:00.000Z"))).toBe("on_time");
    expect(punctualityForSubmit("2026-12-27", new Date("2026-12-27T23:00:00.000Z"))).toBe("missed");
  });

  it("rounds a stored report score from habit points", () => {
    expect(reportScore([1, 0.5, 0], 3)).toBe(50);
    expect(reportScore([1, 1], 3)).toBe(67);
  });
});

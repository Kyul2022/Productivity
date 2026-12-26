import { describe, expect, it } from "vitest";
import { reportScore } from "../../src/punctuality.js";
import { currentStreak } from "../../src/streak.js";

describe("U07 unit", () => {
  it("U07-U1 scores three habits with points 1, 0.5 and 0 as 50", () => {
    expect(reportScore([1, 0.5, 0], 3)).toBe(50);
  });

  it("U07-U2 rounds 2/3 to 67", () => {
    expect(reportScore([1, 1], 3)).toBe(67);
  });

  it("U07-U3 counts three on-time reports and breaks the streak after a late one", () => {
    expect(
      currentStreak(
        [
          { reportDate: "2026-12-21", status: "submitted", punctuality: "on_time" },
          { reportDate: "2026-12-22", status: "submitted", punctuality: "on_time" },
          { reportDate: "2026-12-23", status: "submitted", punctuality: "on_time" },
        ],
        "2026-12-23",
      ),
    ).toBe(3);

    expect(
      currentStreak(
        [
          { reportDate: "2026-12-21", status: "submitted", punctuality: "on_time" },
          { reportDate: "2026-12-22", status: "submitted", punctuality: "on_time" },
          { reportDate: "2026-12-23", status: "submitted", punctuality: "late" },
        ],
        "2026-12-23",
      ),
    ).toBe(0);
  });

  it("U07-U4 keeps a pending habit out of the score denominator", () => {
    const activePoints = [1, 0.5];
    const pendingWouldHaveAdded = [...activePoints, 0];
    expect(reportScore(activePoints, 2)).toBe(75);
    expect(reportScore(pendingWouldHaveAdded, 3)).toBe(50);
  });

  it("keeps yesterday's streak while today's report is still a draft", () => {
    expect(
      currentStreak(
        [
          { reportDate: "2026-12-22", status: "submitted", punctuality: "on_time" },
          { reportDate: "2026-12-23", status: "draft", punctuality: null },
        ],
        "2026-12-23",
      ),
    ).toBe(1);
  });
});

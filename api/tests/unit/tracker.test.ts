import { describe, expect, it } from "vitest";
import { mondayOfCivilDate, weekDates } from "../../src/clock.js";
import { trackerPunctuality } from "../../src/punctuality.js";

describe("U08 unit", () => {
  it("U08-U1 marks 08:59 Douala the next day as on time", () => {
    expect(trackerPunctuality("2026-12-23", new Date("2026-12-24T07:59:00.000Z"), new Date("2026-12-24T07:59:00.000Z"))).toBe(
      "on_time",
    );
  });

  it("U08-U2 marks 09:00 Douala the next day as late", () => {
    expect(trackerPunctuality("2026-12-23", new Date("2026-12-24T08:00:00.000Z"), new Date("2026-12-24T08:00:00.000Z"))).toBe(
      "late",
    );
    expect(trackerPunctuality("2026-12-23", new Date("2026-12-24T08:00:00.000Z"), null)).toBe("late");
  });

  it("U08-U3 marks 00:00 Douala two days later as missed", () => {
    expect(trackerPunctuality("2026-12-23", new Date("2026-12-24T23:00:00.000Z"), null)).toBe("missed");
    expect(
      trackerPunctuality("2026-12-23", new Date("2026-12-24T23:00:00.000Z"), new Date("2026-12-24T23:00:00.000Z")),
    ).toBe("missed");
  });

  it("U08-U4 lists Monday through Sunday", () => {
    expect(mondayOfCivilDate("2026-12-23")).toBe("2026-12-21");
    expect(weekDates("2026-12-21")).toEqual([
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
      "2026-12-27",
    ]);
  });

  it("U08-U5 keeps weekend reports open until Monday 00:00 Douala", () => {
    expect(trackerPunctuality("2026-12-26", new Date("2026-12-27T22:59:00.000Z"), null)).toBe("late");
    expect(trackerPunctuality("2026-12-26", new Date("2026-12-27T23:00:00.000Z"), null)).toBe("missed");
    expect(trackerPunctuality("2026-12-27", new Date("2026-12-27T22:59:00.000Z"), null)).toBeNull();
    expect(trackerPunctuality("2026-12-27", new Date("2026-12-27T23:00:00.000Z"), null)).toBe("missed");
    expect(
      trackerPunctuality("2026-12-27", new Date("2026-12-27T23:00:00.000Z"), new Date("2026-12-27T22:59:00.000Z")),
    ).toBe("on_time");
  });
});

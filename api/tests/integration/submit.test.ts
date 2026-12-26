import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  cookieHeader,
  login,
  registerCoach,
  startTestApp,
  stopTestApp,
  TEST_ORIGIN,
  type TestApp,
} from "../helpers.js";

const coachA = { displayName: "Coach A", phone: "611111111", pin: "123456" };
const coachB = { displayName: "Coach B", phone: "622222222", pin: "654321" };
const memberA = { displayName: "Membre A", phone: "633333333", pin: "111111" };
const memberA2 = { displayName: "Membre A2", phone: "644444444", pin: "222222" };
const memberB = { displayName: "Membre B", phone: "655555555", pin: "333333" };

const SERVER_NOW = "2026-12-23T18:30:00.000Z";
const DOUALA_AFTER_UTC_MIDNIGHT = "2026-12-23T23:30:00.000Z";

function tokenFromUrl(url: string): string {
  return url.split("/invitation/")[1] ?? "";
}

async function loginCookie(ctx: TestApp, phone: string, pin: string, ip: string) {
  const response = await login(ctx.app, phone, pin, TEST_ORIGIN, ip);
  expect(response.statusCode).toBe(200);
  return cookieHeader(response);
}

async function inviteAndJoin(
  ctx: TestApp,
  coachCookie: string,
  member: { displayName: string; phone: string; pin: string },
) {
  const created = await ctx.app.inject({
    method: "POST",
    url: "/api/invitations",
    headers: { origin: TEST_ORIGIN, cookie: coachCookie },
  });
  expect(created.statusCode).toBe(201);
  const token = tokenFromUrl(created.json().url as string);
  const accepted = await ctx.app.inject({
    method: "POST",
    url: `/api/invitations/${token}/accept`,
    headers: { origin: TEST_ORIGIN, "content-type": "application/json" },
    payload: member,
  });
  expect(accepted.statusCode).toBe(201);
  return { cookie: cookieHeader(accepted), id: accepted.json().id as string };
}

async function proposeHabit(ctx: TestApp, cookie: string, payload: Record<string, unknown>) {
  const created = await ctx.app.inject({
    method: "POST",
    url: "/api/habits",
    headers: { origin: TEST_ORIGIN, cookie, "content-type": "application/json" },
    payload,
  });
  expect(created.statusCode).toBe(201);
  return created.json() as { id: string; status: string };
}

async function validateHabit(ctx: TestApp, cookie: string, habitId: string) {
  const validated = await ctx.app.inject({
    method: "POST",
    url: `/api/habits/${habitId}/validate`,
    headers: { origin: TEST_ORIGIN, cookie, "content-type": "application/json" },
    payload: {},
  });
  expect(validated.statusCode).toBe(200);
}

describe("U06 integration", () => {
  let ctx: TestApp;
  let cookieCoachA = "";
  let cookieCoachB = "";
  let cookieMemberA = "";
  let cookieMemberA2 = "";
  let cookieMemberB = "";
  let memberAId = "";
  let quantityId = "";

  beforeAll(async () => {
    ctx = await startTestApp();
    expect((await registerCoach(ctx.app, coachA, TEST_ORIGIN, "203.0.113.71")).statusCode).toBe(201);
    expect((await registerCoach(ctx.app, coachB, TEST_ORIGIN, "203.0.113.72")).statusCode).toBe(201);
    cookieCoachA = await loginCookie(ctx, coachA.phone, coachA.pin, "203.0.113.73");
    cookieCoachB = await loginCookie(ctx, coachB.phone, coachB.pin, "203.0.113.74");
    const joinedA = await inviteAndJoin(ctx, cookieCoachA, memberA);
    cookieMemberA = joinedA.cookie;
    memberAId = joinedA.id;
    cookieMemberA2 = (await inviteAndJoin(ctx, cookieCoachA, memberA2)).cookie;
    cookieMemberB = (await inviteAndJoin(ctx, cookieCoachB, memberB)).cookie;

    quantityId = (
      await proposeHabit(ctx, cookieMemberA, {
        domain: "Santé",
        name: "Boire de l'eau",
        type: "quantity",
        targetValue: 10,
        unit: "verres",
      })
    ).id;
    await validateHabit(ctx, cookieCoachA, quantityId);

    const otherHabit = (
      await proposeHabit(ctx, cookieMemberA2, {
        domain: "Santé",
        name: "Marcher",
        type: "quantity",
        targetValue: 20,
        unit: "minutes",
      })
    ).id;
    await validateHabit(ctx, cookieCoachA, otherHabit);
  });

  afterAll(async () => {
    await stopTestApp(ctx);
  });

  it("U06-I1 stores the server time and freezes the report", async () => {
    const saved = await ctx.app.inject({
      method: "PUT",
      url: `/api/reports/today/entries/${quantityId}`,
      headers: {
        origin: TEST_ORIGIN,
        cookie: cookieMemberA,
        "content-type": "application/json",
        "x-achieve-now": SERVER_NOW,
      },
      payload: { quantityValue: 10 },
    });
    expect(saved.statusCode).toBe(200);

    const submitted = await ctx.app.inject({
      method: "POST",
      url: "/api/reports/today/submit",
      headers: {
        origin: TEST_ORIGIN,
        cookie: cookieMemberA,
        "content-type": "application/json",
        "x-achieve-now": SERVER_NOW,
      },
      payload: {},
    });
    expect(submitted.statusCode).toBe(200);
    expect(submitted.json().status).toBe("submitted");
    expect(submitted.json().submittedAt).toBe(SERVER_NOW);
    expect(submitted.json().punctuality).toBe("on_time");
    expect(submitted.json().reportDate).toBe("2026-12-23");

    const stored = await ctx.pool.query<{ submitted_at: Date; status: string }>(
      `SELECT submitted_at, status FROM daily_reports WHERE user_id = $1 AND report_date = $2`,
      [memberAId, "2026-12-23"],
    );
    expect(stored.rows[0]?.status).toBe("submitted");
    expect(new Date(stored.rows[0].submitted_at).toISOString()).toBe(SERVER_NOW);
  });

  it("U06-I2 keeps entries unchanged after submit", async () => {
    const today = await ctx.app.inject({
      method: "GET",
      url: "/api/reports/today",
      headers: { cookie: cookieMemberA, "x-achieve-now": SERVER_NOW },
    });
    expect(today.statusCode).toBe(200);
    expect(today.json().status).toBe("submitted");
    const habit = (today.json().habits as Array<{ id: string; entry: { quantityValue: number } | null }>).find(
      (item) => item.id === quantityId,
    );
    expect(habit?.entry?.quantityValue).toBe(10);

    const changed = await ctx.app.inject({
      method: "PUT",
      url: `/api/reports/today/entries/${quantityId}`,
      headers: {
        origin: TEST_ORIGIN,
        cookie: cookieMemberA,
        "content-type": "application/json",
        "x-achieve-now": SERVER_NOW,
      },
      payload: { quantityValue: 1 },
    });
    expect(changed.statusCode).toBe(409);

    const again = await ctx.app.inject({
      method: "GET",
      url: "/api/reports/today",
      headers: { cookie: cookieMemberA, "x-achieve-now": SERVER_NOW },
    });
    const frozen = (again.json().habits as Array<{ id: string; entry: { quantityValue: number } | null }>).find(
      (item) => item.id === quantityId,
    );
    expect(frozen?.entry?.quantityValue).toBe(10);
  });

  it("U06-I3 uses the Douala civil day when UTC is still the previous date", async () => {
    const submitted = await ctx.app.inject({
      method: "POST",
      url: "/api/reports/today/submit",
      headers: {
        origin: TEST_ORIGIN,
        cookie: cookieMemberA2,
        "content-type": "application/json",
        "x-achieve-now": DOUALA_AFTER_UTC_MIDNIGHT,
      },
      payload: {},
    });
    expect(submitted.statusCode).toBe(200);
    expect(submitted.json().reportDate).toBe("2026-12-24");
    expect(submitted.json().submittedAt).toBe(DOUALA_AFTER_UTC_MIDNIGHT);

    const stored = await ctx.pool.query<{ report_date: string }>(
      `SELECT report_date::text AS report_date FROM daily_reports WHERE user_id = (
         SELECT id FROM users WHERE phone_e164 = $1
       )`,
      ["+237644444444"],
    );
    expect(stored.rows.map((row) => row.report_date)).toContain("2026-12-24");
    expect(stored.rows.map((row) => row.report_date)).not.toContain("2026-12-23");
  });

  it("U06-X1 ignores a client clock and keeps the server instant", async () => {
    const submitted = await ctx.app.inject({
      method: "POST",
      url: "/api/reports/today/submit",
      headers: {
        origin: TEST_ORIGIN,
        cookie: cookieMemberB,
        "content-type": "application/json",
        "x-achieve-now": SERVER_NOW,
      },
      payload: {
        submittedAt: "2026-12-22T10:00:00.000Z",
        clientNow: "2026-12-24T10:00:00.000Z",
        now: "2020-01-01T00:00:00.000Z",
      },
    });
    expect(submitted.statusCode).toBe(200);
    expect(submitted.json().submittedAt).toBe(SERVER_NOW);
    expect(submitted.json().reportDate).toBe("2026-12-23");
  });

  it("U06-X2 refuses a second submit and keeps a single report", async () => {
    const second = await ctx.app.inject({
      method: "POST",
      url: "/api/reports/today/submit",
      headers: {
        origin: TEST_ORIGIN,
        cookie: cookieMemberA,
        "content-type": "application/json",
        "x-achieve-now": SERVER_NOW,
      },
      payload: {},
    });
    expect(second.statusCode).toBe(409);

    const count = await ctx.pool.query<{ n: string }>(
      `SELECT count(*)::text AS n FROM daily_reports WHERE user_id = $1 AND report_date = $2`,
      [memberAId, "2026-12-23"],
    );
    expect(count.rows[0]?.n).toBe("1");
  });

  it("U06-X3 refuses yesterday or tomorrow as the report date", async () => {
    const yesterday = await ctx.app.inject({
      method: "POST",
      url: "/api/reports/today/submit",
      headers: {
        origin: TEST_ORIGIN,
        cookie: cookieMemberB,
        "content-type": "application/json",
        "x-achieve-now": "2026-12-24T10:00:00.000Z",
      },
      payload: { reportDate: "2026-12-23" },
    });
    expect(yesterday.statusCode).toBe(409);

    const tomorrow = await ctx.app.inject({
      method: "POST",
      url: "/api/reports/today/submit",
      headers: {
        origin: TEST_ORIGIN,
        cookie: cookieMemberB,
        "content-type": "application/json",
        "x-achieve-now": "2026-12-24T10:00:00.000Z",
      },
      payload: { reportDate: "2026-12-25" },
    });
    expect(tomorrow.statusCode).toBe(409);
  });

  it("U06-X4 refuses submitting another member report", async () => {
    const asCoach = await ctx.app.inject({
      method: "POST",
      url: "/api/reports/today/submit",
      headers: { origin: TEST_ORIGIN, cookie: cookieCoachA, "content-type": "application/json" },
      payload: {},
    });
    expect(asCoach.statusCode).toBe(403);

    const asOtherMember = await ctx.app.inject({
      method: "POST",
      url: "/api/reports/today/submit",
      headers: {
        origin: TEST_ORIGIN,
        cookie: cookieMemberA2,
        "content-type": "application/json",
        "x-achieve-now": SERVER_NOW,
      },
      payload: { userId: memberAId },
    });
    expect(asOtherMember.statusCode).toBe(200);

    const memberAReport = await ctx.pool.query<{ status: string }>(
      `SELECT status FROM daily_reports WHERE user_id = $1 AND report_date = $2`,
      [memberAId, "2026-12-23"],
    );
    expect(memberAReport.rows[0]?.status).toBe("submitted");

    const otherGroup = await ctx.app.inject({
      method: "POST",
      url: "/api/reports/today/submit",
      headers: {
        origin: TEST_ORIGIN,
        cookie: cookieCoachB,
        "content-type": "application/json",
      },
      payload: { userId: memberAId },
    });
    expect(otherGroup.statusCode).toBe(403);
  });

  it("U06-X5 refuses changing an entry after submit", async () => {
    const changed = await ctx.app.inject({
      method: "PUT",
      url: `/api/reports/today/entries/${quantityId}`,
      headers: {
        origin: TEST_ORIGIN,
        cookie: cookieMemberA,
        "content-type": "application/json",
        "x-achieve-now": SERVER_NOW,
      },
      payload: { quantityValue: 0 },
    });
    expect(changed.statusCode).toBe(409);
  });
});

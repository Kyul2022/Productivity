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

describe("U07 integration", () => {
  let ctx: TestApp;
  let cookieCoachA = "";
  let cookieCoachB = "";
  let cookieMemberA = "";
  let cookieMemberA2 = "";
  let cookieMemberB = "";
  let memberAId = "";
  let memberA2Id = "";
  let quantityId = "";
  let timeId = "";
  let booleanId = "";

  beforeAll(async () => {
    ctx = await startTestApp();
    expect((await registerCoach(ctx.app, coachA, TEST_ORIGIN, "203.0.113.81")).statusCode).toBe(201);
    expect((await registerCoach(ctx.app, coachB, TEST_ORIGIN, "203.0.113.82")).statusCode).toBe(201);
    cookieCoachA = await loginCookie(ctx, coachA.phone, coachA.pin, "203.0.113.83");
    cookieCoachB = await loginCookie(ctx, coachB.phone, coachB.pin, "203.0.113.84");
    const joinedA = await inviteAndJoin(ctx, cookieCoachA, memberA);
    cookieMemberA = joinedA.cookie;
    memberAId = joinedA.id;
    const joinedA2 = await inviteAndJoin(ctx, cookieCoachA, memberA2);
    cookieMemberA2 = joinedA2.cookie;
    memberA2Id = joinedA2.id;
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
    timeId = (
      await proposeHabit(ctx, cookieMemberA, {
        domain: "Santé",
        name: "Coucher",
        type: "time",
        targetTime: "23:00",
      })
    ).id;
    booleanId = (
      await proposeHabit(ctx, cookieMemberA, {
        domain: "Sport",
        name: "Marcher",
        type: "boolean",
      })
    ).id;
    await validateHabit(ctx, cookieCoachA, quantityId);
    await validateHabit(ctx, cookieCoachA, timeId);
    await validateHabit(ctx, cookieCoachA, booleanId);
    await proposeHabit(ctx, cookieMemberA, {
      domain: "Foi",
      name: "Prière",
      type: "boolean",
    });

    const otherHabit = (
      await proposeHabit(ctx, cookieMemberA2, {
        domain: "Santé",
        name: "Dormir",
        type: "boolean",
      })
    ).id;
    await validateHabit(ctx, cookieCoachA, otherHabit);
  });

  afterAll(async () => {
    await stopTestApp(ctx);
  });

  it("U07-I1 returns score and streak after submit", async () => {
    const headers = {
      origin: TEST_ORIGIN,
      cookie: cookieMemberA,
      "content-type": "application/json",
      "x-achieve-now": SERVER_NOW,
    };
    expect(
      (
        await ctx.app.inject({
          method: "PUT",
          url: `/api/reports/today/entries/${quantityId}`,
          headers,
          payload: { quantityValue: 10 },
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (
        await ctx.app.inject({
          method: "PUT",
          url: `/api/reports/today/entries/${timeId}`,
          headers,
          payload: { timeValue: "23:20" },
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (
        await ctx.app.inject({
          method: "PUT",
          url: `/api/reports/today/entries/${booleanId}`,
          headers,
          payload: { booleanValue: false },
        })
      ).statusCode,
    ).toBe(200);

    const submitted = await ctx.app.inject({
      method: "POST",
      url: "/api/reports/today/submit",
      headers,
      payload: {},
    });
    expect(submitted.statusCode).toBe(200);
    expect(submitted.json().score).toBe(50);

    const score = await ctx.app.inject({
      method: "GET",
      url: "/api/me/score",
      headers: { cookie: cookieMemberA, "x-achieve-now": SERVER_NOW },
    });
    expect(score.statusCode).toBe(200);
    expect(score.json()).toMatchObject({
      reportDate: "2026-12-23",
      status: "submitted",
      score: 50,
      streak: 1,
    });
  });

  it("U07-I2 lets the coach read a member score from the same group", async () => {
    const score = await ctx.app.inject({
      method: "GET",
      url: `/api/members/${memberAId}/score`,
      headers: { cookie: cookieCoachA, "x-achieve-now": SERVER_NOW },
    });
    expect(score.statusCode).toBe(200);
    expect(score.json()).toMatchObject({
      member: { id: memberAId, displayName: "Membre A" },
      score: 50,
      streak: 1,
    });
  });

  it("lets the member and the coach read the submitted report details", async () => {
    const memberView = await ctx.app.inject({
      method: "GET",
      url: "/api/reports/2026-12-23",
      headers: { cookie: cookieMemberA, "x-achieve-now": SERVER_NOW },
    });
    expect(memberView.statusCode).toBe(200);
    expect(memberView.json().status).toBe("submitted");
    expect(memberView.json().score).toBe(50);
    const habits = memberView.json().habits as Array<{
      name: string;
      entry: { color: string; quantityValue?: number; timeValue?: string; booleanValue?: boolean } | null;
    }>;
    expect(habits.map((habit) => habit.name)).toEqual(["Boire de l'eau", "Coucher", "Marcher"]);
    expect(habits.find((habit) => habit.name === "Boire de l'eau")?.entry).toMatchObject({
      quantityValue: 10,
      color: "green",
    });
    expect(habits.find((habit) => habit.name === "Coucher")?.entry).toMatchObject({
      timeValue: "23:20",
      color: "orange",
    });
    expect(habits.find((habit) => habit.name === "Marcher")?.entry).toMatchObject({
      booleanValue: false,
      color: "red",
    });
    expect(habits.some((habit) => habit.name === "Prière")).toBe(false);

    const coachView = await ctx.app.inject({
      method: "GET",
      url: `/api/members/${memberAId}/reports/today`,
      headers: { cookie: cookieCoachA, "x-achieve-now": SERVER_NOW },
    });
    expect(coachView.statusCode).toBe(200);
    expect(coachView.json().member.displayName).toBe("Membre A");
    expect(coachView.json().habits).toHaveLength(3);
    expect(coachView.json().score).toBe(50);
  });

  it("U07-X1 ignores a forged score and keeps the calculated value", async () => {
    const forgedPut = await ctx.app.inject({
      method: "PUT",
      url: `/api/reports/today/entries/${quantityId}`,
      headers: {
        origin: TEST_ORIGIN,
        cookie: cookieMemberA,
        "content-type": "application/json",
        "x-achieve-now": SERVER_NOW,
      },
      payload: { quantityValue: 10, score: 100 },
    });
    expect(forgedPut.statusCode).toBe(409);

    const forgedSubmit = await ctx.app.inject({
      method: "POST",
      url: "/api/reports/today/submit",
      headers: {
        origin: TEST_ORIGIN,
        cookie: cookieMemberA2,
        "content-type": "application/json",
        "x-achieve-now": SERVER_NOW,
      },
      payload: { score: 100 },
    });
    expect(forgedSubmit.statusCode).toBe(200);
    expect(forgedSubmit.json().score).toBe(0);

    const stored = await ctx.pool.query<{ score: number }>(
      `SELECT score FROM daily_reports WHERE user_id = $1 AND report_date = $2`,
      [memberA2Id, "2026-12-23"],
    );
    expect(stored.rows[0]?.score).toBe(0);
  });

  it("U07-X2 refuses a member reading another member score or report", async () => {
    const otherScore = await ctx.app.inject({
      method: "GET",
      url: `/api/members/${memberA2Id}/score`,
      headers: { cookie: cookieMemberA, "x-achieve-now": SERVER_NOW },
    });
    expect(otherScore.statusCode).toBe(403);
    expect(otherScore.json().score).toBeUndefined();

    const otherReport = await ctx.app.inject({
      method: "GET",
      url: `/api/members/${memberA2Id}/reports/today`,
      headers: { cookie: cookieMemberA, "x-achieve-now": SERVER_NOW },
    });
    expect(otherReport.statusCode).toBe(403);
    expect(JSON.stringify(otherReport.json())).not.toContain("Dormir");
  });

  it("U07-X4 hides another group score from coach B", async () => {
    const score = await ctx.app.inject({
      method: "GET",
      url: `/api/members/${memberAId}/score`,
      headers: { cookie: cookieCoachB, "x-achieve-now": SERVER_NOW },
    });
    expect(score.statusCode).toBe(404);
    expect(score.json().score).toBeUndefined();

    const report = await ctx.app.inject({
      method: "GET",
      url: `/api/members/${memberAId}/reports/today`,
      headers: { cookie: cookieCoachB, "x-achieve-now": SERVER_NOW },
    });
    expect(report.statusCode).toBe(404);
    expect(JSON.stringify(report.json())).not.toContain("Boire");
  });

  it("U07-X3 ignores a forged streak from the client", async () => {
    const submitted = await ctx.app.inject({
      method: "POST",
      url: "/api/reports/today/submit",
      headers: {
        origin: TEST_ORIGIN,
        cookie: cookieMemberB,
        "content-type": "application/json",
        "x-achieve-now": SERVER_NOW,
      },
      payload: { streak: 99 },
    });
    expect(submitted.statusCode).toBe(200);

    const score = await ctx.app.inject({
      method: "GET",
      url: "/api/me/score",
      headers: { cookie: cookieMemberB, "x-achieve-now": SERVER_NOW },
    });
    expect(score.statusCode).toBe(200);
    expect(score.json().streak).toBe(1);
    expect(score.json().streak).not.toBe(99);
  });
});

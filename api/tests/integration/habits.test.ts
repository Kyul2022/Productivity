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

describe("U03 integration", () => {
  let ctx: TestApp;
  let cookieCoachA = "";
  let cookieCoachB = "";
  let cookieMemberA = "";
  let cookieMemberA2 = "";
  let cookieMemberB = "";
  let memberAId = "";
  let memberA2Id = "";

  beforeAll(async () => {
    ctx = await startTestApp();
    expect((await registerCoach(ctx.app, coachA, TEST_ORIGIN, "203.0.113.41")).statusCode).toBe(201);
    expect((await registerCoach(ctx.app, coachB, TEST_ORIGIN, "203.0.113.42")).statusCode).toBe(201);
    cookieCoachA = await loginCookie(ctx, coachA.phone, coachA.pin, "203.0.113.41");
    cookieCoachB = await loginCookie(ctx, coachB.phone, coachB.pin, "203.0.113.42");
    const joinedA = await inviteAndJoin(ctx, cookieCoachA, memberA);
    cookieMemberA = joinedA.cookie;
    memberAId = joinedA.id;
    const joinedA2 = await inviteAndJoin(ctx, cookieCoachA, memberA2);
    cookieMemberA2 = joinedA2.cookie;
    memberA2Id = joinedA2.id;
    const joinedB = await inviteAndJoin(ctx, cookieCoachB, memberB);
    cookieMemberB = joinedB.cookie;
  });

  afterAll(async () => {
    await stopTestApp(ctx);
  });

  it("U03-I1 creates a pending habit visible to the member", async () => {
    const created = await ctx.app.inject({
      method: "POST",
      url: "/api/habits",
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: {
        domain: "Sport",
        name: "Pompes",
        type: "quantity",
        targetValue: 10,
        unit: "répétitions",
      },
    });
    expect(created.statusCode).toBe(201);
    expect(created.json().status).toBe("pending");
    expect(created.json().name).toBe("Pompes");

    const listed = await ctx.app.inject({
      method: "GET",
      url: "/api/habits",
      headers: { cookie: cookieMemberA },
    });
    expect(listed.statusCode).toBe(200);
    expect(listed.json().habits).toHaveLength(1);
    expect(listed.json().habits[0].status).toBe("pending");
    expect(listed.json().habits[0].id).toBe(created.json().id);
  });

  it("U03-I2 lists several habits from distinct domains", async () => {
    const timeHabit = await ctx.app.inject({
      method: "POST",
      url: "/api/habits",
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: {
        domain: "Sommeil",
        name: "Coucher",
        type: "time",
        targetTime: "23:00",
      },
    });
    expect(timeHabit.statusCode).toBe(201);

    const booleanHabit = await ctx.app.inject({
      method: "POST",
      url: "/api/habits",
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: {
        domain: "Foi",
        name: "Prière",
        type: "boolean",
      },
    });
    expect(booleanHabit.statusCode).toBe(201);

    const listed = await ctx.app.inject({
      method: "GET",
      url: "/api/habits",
      headers: { cookie: cookieMemberA },
    });
    expect(listed.statusCode).toBe(200);
    const domains = listed.json().habits.map((habit: { domain: string }) => habit.domain);
    expect(domains).toEqual(["Sport", "Sommeil", "Foi"]);
    expect(listed.json().habits.every((habit: { status: string }) => habit.status === "pending")).toBe(true);
  });

  it("U03-I3 stores a weekday habit with only the chosen days", async () => {
    const created = await ctx.app.inject({
      method: "POST",
      url: "/api/habits",
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: {
        domain: "Famille",
        name: "Laisser les enfants à l'école",
        type: "boolean",
        repeatMode: "weekdays",
        weekdays: [1, 2, 3, 4, 5],
      },
    });
    expect(created.statusCode).toBe(201);
    expect(created.json().repeatMode).toBe("weekdays");
    expect(created.json().weekdays).toEqual([1, 2, 3, 4, 5]);
  });

  it("U03-X1 stores a script name as text", async () => {
    const scriptName = "<script>alert(1)</script>";
    const created = await ctx.app.inject({
      method: "POST",
      url: "/api/habits",
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: {
        domain: "Test",
        name: scriptName,
        type: "boolean",
      },
    });
    expect(created.statusCode).toBe(201);
    expect(created.json().name).toBe(scriptName);

    const stored = await ctx.pool.query<{ name: string }>(`SELECT name FROM habits WHERE id = $1`, [
      created.json().id,
    ]);
    expect(stored.rows[0]?.name).toBe(scriptName);
  });

  it("U03-X2 refuses a negative objective and creates nothing", async () => {
    const before = await ctx.pool.query(`SELECT id FROM habits WHERE user_id = $1`, [memberAId]);
    const created = await ctx.app.inject({
      method: "POST",
      url: "/api/habits",
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: {
        domain: "Sport",
        name: "Course",
        type: "quantity",
        targetValue: -5,
        unit: "km",
      },
    });
    expect(created.statusCode).toBe(400);
    const after = await ctx.pool.query(`SELECT id FROM habits WHERE user_id = $1`, [memberAId]);
    expect(after.rowCount).toBe(before.rowCount);
  });

  it("U03-X3 ignores another member id and keeps the habit on the session owner", async () => {
    const created = await ctx.app.inject({
      method: "POST",
      url: "/api/habits",
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: {
        domain: "Sport",
        name: "Pour un autre",
        type: "boolean",
        userId: memberA2Id,
        user_id: memberA2Id,
      },
    });
    expect(created.statusCode).toBe(201);

    const owner = await ctx.pool.query<{ user_id: string }>(`SELECT user_id FROM habits WHERE id = $1`, [
      created.json().id,
    ]);
    expect(owner.rows[0]?.user_id).toBe(memberAId);

    const otherList = await ctx.app.inject({
      method: "GET",
      url: "/api/habits",
      headers: { cookie: cookieMemberA2 },
    });
    expect(otherList.statusCode).toBe(200);
    expect(otherList.json().habits.some((habit: { name: string }) => habit.name === "Pour un autre")).toBe(false);

    const groupBList = await ctx.app.inject({
      method: "GET",
      url: "/api/habits",
      headers: { cookie: cookieMemberB },
    });
    expect(groupBList.statusCode).toBe(200);
    expect(groupBList.json().habits).toEqual([]);
  });

  it("U03-X4 refuses an empty or too long name", async () => {
    const empty = await ctx.app.inject({
      method: "POST",
      url: "/api/habits",
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: { domain: "Sport", name: "   ", type: "boolean" },
    });
    expect(empty.statusCode).toBe(400);

    const tooLong = await ctx.app.inject({
      method: "POST",
      url: "/api/habits",
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: { domain: "Sport", name: "a".repeat(81), type: "boolean" },
    });
    expect(tooLong.statusCode).toBe(400);
  });

  it("U03-X5 refuses a weekday habit with no day selected", async () => {
    const before = await ctx.pool.query(`SELECT id FROM habits WHERE user_id = $1`, [memberAId]);
    const created = await ctx.app.inject({
      method: "POST",
      url: "/api/habits",
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: {
        domain: "Famille",
        name: "École",
        type: "boolean",
        repeatMode: "weekdays",
        weekdays: [],
      },
    });
    expect(created.statusCode).toBe(400);
    const after = await ctx.pool.query(`SELECT id FROM habits WHERE user_id = $1`, [memberAId]);
    expect(after.rowCount).toBe(before.rowCount);
  });

  it("refuses habit creation by a coach and hides another group", async () => {
    const coachCreate = await ctx.app.inject({
      method: "POST",
      url: "/api/habits",
      headers: { origin: TEST_ORIGIN, cookie: cookieCoachA, "content-type": "application/json" },
      payload: { domain: "Sport", name: "Coach", type: "boolean" },
    });
    expect(coachCreate.statusCode).toBe(403);

    const coachList = await ctx.app.inject({
      method: "GET",
      url: "/api/habits",
      headers: { cookie: cookieCoachB },
    });
    expect(coachList.statusCode).toBe(403);
  });
});

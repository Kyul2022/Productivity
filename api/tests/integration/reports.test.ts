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

describe("U05 integration", () => {
  let ctx: TestApp;
  let cookieCoachA = "";
  let cookieCoachB = "";
  let cookieMemberA = "";
  let cookieMemberA2 = "";
  let cookieMemberB = "";
  let quantityId = "";
  let timeId = "";
  let booleanId = "";
  let pendingId = "";
  let memberBHabitId = "";

  beforeAll(async () => {
    ctx = await startTestApp();
    expect((await registerCoach(ctx.app, coachA, TEST_ORIGIN, "203.0.113.61")).statusCode).toBe(201);
    expect((await registerCoach(ctx.app, coachB, TEST_ORIGIN, "203.0.113.62")).statusCode).toBe(201);
    cookieCoachA = await loginCookie(ctx, coachA.phone, coachA.pin, "203.0.113.63");
    cookieCoachB = await loginCookie(ctx, coachB.phone, coachB.pin, "203.0.113.64");
    cookieMemberA = (await inviteAndJoin(ctx, cookieCoachA, memberA)).cookie;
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
    timeId = (
      await proposeHabit(ctx, cookieMemberA, {
        domain: "Santé",
        name: "Se coucher",
        type: "time",
        targetTime: "23:00",
      })
    ).id;
    booleanId = (
      await proposeHabit(ctx, cookieMemberA, {
        domain: "Famille",
        name: "Laisser les enfants à l'école",
        type: "boolean",
      })
    ).id;
    pendingId = (
      await proposeHabit(ctx, cookieMemberA, {
        domain: "Sport",
        name: "Marcher",
        type: "quantity",
        targetValue: 20,
        unit: "minutes",
      })
    ).id;
    memberBHabitId = (
      await proposeHabit(ctx, cookieMemberB, {
        domain: "Santé",
        name: "Boire de l'eau",
        type: "quantity",
        targetValue: 8,
        unit: "verres",
      })
    ).id;

    await validateHabit(ctx, cookieCoachA, quantityId);
    await validateHabit(ctx, cookieCoachA, timeId);
    await validateHabit(ctx, cookieCoachA, booleanId);
    await validateHabit(ctx, cookieCoachB, memberBHabitId);
  });

  afterAll(async () => {
    await stopTestApp(ctx);
  });

  it("U05-I1 stores a draft and reads the same values back", async () => {
    const saved = await ctx.app.inject({
      method: "PUT",
      url: `/api/reports/today/entries/${quantityId}`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: { quantityValue: 4 },
    });
    expect(saved.statusCode).toBe(200);
    expect(saved.json()).toMatchObject({ quantityValue: 4, color: "orange", points: 0.4 });

    const today = await ctx.app.inject({
      method: "GET",
      url: "/api/reports/today",
      headers: { cookie: cookieMemberA },
    });
    expect(today.statusCode).toBe(200);
    expect(today.json().status).toBe("draft");
    const habit = (today.json().habits as Array<{ id: string; entry: { quantityValue: number } | null }>).find(
      (item) => item.id === quantityId,
    );
    expect(habit?.entry?.quantityValue).toBe(4);
  });

  it("U05-I2 returns the color computed by the server", async () => {
    const saved = await ctx.app.inject({
      method: "PUT",
      url: `/api/reports/today/entries/${timeId}`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: { timeValue: "23:20" },
    });
    expect(saved.statusCode).toBe(200);
    expect(saved.json().color).toBe("orange");
    expect(saved.json().points).toBe(0.5);
  });

  it("U05-I3 refuses an entry on a habit that is not active", async () => {
    const refused = await ctx.app.inject({
      method: "PUT",
      url: `/api/reports/today/entries/${pendingId}`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: { quantityValue: 10 },
    });
    expect(refused.statusCode).toBe(409);

    const today = await ctx.app.inject({
      method: "GET",
      url: "/api/reports/today",
      headers: { cookie: cookieMemberA },
    });
    const ids = (today.json().habits as Array<{ id: string }>).map((habit) => habit.id);
    expect(ids).not.toContain(pendingId);
  });

  it("U05-X1 refuses absurd values", async () => {
    const negative = await ctx.app.inject({
      method: "PUT",
      url: `/api/reports/today/entries/${quantityId}`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: { quantityValue: -1 },
    });
    expect(negative.statusCode).toBe(400);

    const badTime = await ctx.app.inject({
      method: "PUT",
      url: `/api/reports/today/entries/${timeId}`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: { timeValue: "25:99" },
    });
    expect(badTime.statusCode).toBe(400);

    const badBoolean = await ctx.app.inject({
      method: "PUT",
      url: `/api/reports/today/entries/${booleanId}`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: { booleanValue: "peut-être" },
    });
    expect(badBoolean.statusCode).toBe(400);
  });

  it("U05-X2 ignores a client color and recomputes it", async () => {
    const saved = await ctx.app.inject({
      method: "PUT",
      url: `/api/reports/today/entries/${quantityId}`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: { quantityValue: 0, color: "green" },
    });
    expect(saved.statusCode).toBe(200);
    expect(saved.json().color).toBe("red");
    expect(saved.json().points).toBe(0);
  });

  it("U05-X3 refuses writing another member report", async () => {
    const asMember = await ctx.app.inject({
      method: "PUT",
      url: `/api/reports/today/entries/${quantityId}`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA2, "content-type": "application/json" },
      payload: { quantityValue: 10 },
    });
    expect([403, 404]).toContain(asMember.statusCode);

    const asCoach = await ctx.app.inject({
      method: "GET",
      url: "/api/reports/today",
      headers: { cookie: cookieCoachA },
    });
    expect(asCoach.statusCode).toBe(403);

    const otherGroup = await ctx.app.inject({
      method: "PUT",
      url: `/api/reports/today/entries/${quantityId}`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberB, "content-type": "application/json" },
      payload: { quantityValue: 10 },
    });
    expect(otherGroup.statusCode).toBe(404);
  });

  it("U05-X4 refuses another member habit id", async () => {
    const refused = await ctx.app.inject({
      method: "PUT",
      url: `/api/reports/today/entries/${memberBHabitId}`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: { quantityValue: 8 },
    });
    expect(refused.statusCode).toBe(404);
  });
});

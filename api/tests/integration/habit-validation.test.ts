import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { habitsForChecklist } from "../../src/habit.js";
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

async function proposeHabit(
  ctx: TestApp,
  cookie: string,
  payload: Record<string, unknown>,
) {
  const created = await ctx.app.inject({
    method: "POST",
    url: "/api/habits",
    headers: { origin: TEST_ORIGIN, cookie, "content-type": "application/json" },
    payload,
  });
  expect(created.statusCode).toBe(201);
  return created.json() as { id: string; status: string; toleranceMinutes: number | null };
}

describe("U04 integration", () => {
  let ctx: TestApp;
  let cookieCoachA = "";
  let cookieCoachB = "";
  let cookieMemberA = "";
  let cookieMemberA2 = "";
  let cookieMemberB = "";
  let memberAId = "";
  let memberA2Id = "";
  let memberBId = "";

  beforeAll(async () => {
    ctx = await startTestApp();
    expect((await registerCoach(ctx.app, coachA, TEST_ORIGIN, "203.0.113.51")).statusCode).toBe(201);
    expect((await registerCoach(ctx.app, coachB, TEST_ORIGIN, "203.0.113.52")).statusCode).toBe(201);
    cookieCoachA = await loginCookie(ctx, coachA.phone, coachA.pin, "203.0.113.51");
    cookieCoachB = await loginCookie(ctx, coachB.phone, coachB.pin, "203.0.113.52");
    const joinedA = await inviteAndJoin(ctx, cookieCoachA, memberA);
    cookieMemberA = joinedA.cookie;
    memberAId = joinedA.id;
    const joinedA2 = await inviteAndJoin(ctx, cookieCoachA, memberA2);
    cookieMemberA2 = joinedA2.cookie;
    memberA2Id = joinedA2.id;
    const joinedB = await inviteAndJoin(ctx, cookieCoachB, memberB);
    cookieMemberB = joinedB.cookie;
    memberBId = joinedB.id;
  });

  afterAll(async () => {
    await stopTestApp(ctx);
  });

  it("U04-I1 lets the coach adjust the objective and tolerance, then activates the habit", async () => {
    const quantity = await proposeHabit(ctx, cookieMemberA, {
      domain: "Sport",
      name: "Pompes",
      type: "quantity",
      targetValue: 10,
      unit: "répétitions",
    });
    const timed = await proposeHabit(ctx, cookieMemberA, {
      domain: "Sommeil",
      name: "Coucher",
      type: "time",
      targetTime: "23:00",
    });
    expect(timed.toleranceMinutes).toBe(30);

    const validatedQuantity = await ctx.app.inject({
      method: "POST",
      url: `/api/habits/${quantity.id}/validate`,
      headers: { origin: TEST_ORIGIN, cookie: cookieCoachA, "content-type": "application/json" },
      payload: { targetValue: 12, unit: "répétitions" },
    });
    expect(validatedQuantity.statusCode).toBe(200);
    expect(validatedQuantity.json().status).toBe("active");
    expect(validatedQuantity.json().targetValue).toBe(12);

    const validatedTime = await ctx.app.inject({
      method: "POST",
      url: `/api/habits/${timed.id}/validate`,
      headers: { origin: TEST_ORIGIN, cookie: cookieCoachA, "content-type": "application/json" },
      payload: { targetTime: "22:30", toleranceMinutes: 15 },
    });
    expect(validatedTime.statusCode).toBe(200);
    expect(validatedTime.json().status).toBe("active");
    expect(validatedTime.json().targetTime).toBe("22:30");
    expect(validatedTime.json().toleranceMinutes).toBe(15);

    const memberList = await ctx.app.inject({
      method: "GET",
      url: "/api/habits",
      headers: { cookie: cookieMemberA },
    });
    expect(memberList.statusCode).toBe(200);
    const active = memberList.json().habits.filter((habit: { status: string }) => habit.status === "active");
    expect(active.map((habit: { id: string }) => habit.id).sort()).toEqual([quantity.id, timed.id].sort());
  });

  it("U04-I2 rejects a habit so it stays out of the checklist", async () => {
    const habit = await proposeHabit(ctx, cookieMemberA, {
      domain: "Foi",
      name: "Prière du soir",
      type: "boolean",
    });

    const rejected = await ctx.app.inject({
      method: "POST",
      url: `/api/habits/${habit.id}/reject`,
      headers: { origin: TEST_ORIGIN, cookie: cookieCoachA, "content-type": "application/json" },
      payload: {},
    });
    expect(rejected.statusCode).toBe(200);
    expect(rejected.json().status).toBe("rejected");

    const memberList = await ctx.app.inject({
      method: "GET",
      url: "/api/habits",
      headers: { cookie: cookieMemberA },
    });
    const listed = memberList.json().habits as Array<{ id: string; status: string }>;
    expect(listed.find((item) => item.id === habit.id)?.status).toBe("rejected");
    expect(habitsForChecklist(listed).some((item) => item.id === habit.id)).toBe(false);
  });

  it("U04-I3 shows the coach only the proposals of members in their group", async () => {
    const otherGroupHabit = await proposeHabit(ctx, cookieMemberB, {
      domain: "Sport",
      name: "Course B",
      type: "boolean",
    });
    const sameGroupHabit = await proposeHabit(ctx, cookieMemberA2, {
      domain: "Santé",
      name: "Eau A2",
      type: "quantity",
      targetValue: 1,
      unit: "litre",
    });

    const coachAList = await ctx.app.inject({
      method: "GET",
      url: `/api/members/${memberA2Id}/habits`,
      headers: { cookie: cookieCoachA },
    });
    expect(coachAList.statusCode).toBe(200);
    expect(coachAList.json().habits.some((habit: { id: string }) => habit.id === sameGroupHabit.id)).toBe(true);
    expect(coachAList.json().habits.some((habit: { name: string }) => habit.name === "Course B")).toBe(false);

    const coachAOnB = await ctx.app.inject({
      method: "GET",
      url: `/api/members/${memberBId}/habits`,
      headers: { cookie: cookieCoachA },
    });
    expect(coachAOnB.statusCode).toBe(404);
    expect(coachAOnB.json().habits).toBeUndefined();

    const coachBList = await ctx.app.inject({
      method: "GET",
      url: `/api/members/${memberBId}/habits`,
      headers: { cookie: cookieCoachB },
    });
    expect(coachBList.statusCode).toBe(200);
    expect(coachBList.json().habits.some((habit: { id: string }) => habit.id === otherGroupHabit.id)).toBe(true);
  });

  it("U04-X1 refuses a member who tries to validate a habit", async () => {
    const habit = await proposeHabit(ctx, cookieMemberA, {
      domain: "Sport",
      name: "Gainage",
      type: "boolean",
    });

    const attempt = await ctx.app.inject({
      method: "POST",
      url: `/api/habits/${habit.id}/validate`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: {},
    });
    expect(attempt.statusCode).toBe(403);

    const stored = await ctx.pool.query<{ status: string }>(`SELECT status FROM habits WHERE id = $1`, [habit.id]);
    expect(stored.rows[0]?.status).toBe("pending");
  });

  it("U04-X2 refuses a member who tries to change the tolerance", async () => {
    const habit = await proposeHabit(ctx, cookieMemberA, {
      domain: "Sommeil",
      name: "Réveil",
      type: "time",
      targetTime: "06:30",
    });

    const attempt = await ctx.app.inject({
      method: "POST",
      url: `/api/habits/${habit.id}/validate`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA, "content-type": "application/json" },
      payload: { toleranceMinutes: 5 },
    });
    expect(attempt.statusCode).toBe(403);

    const stored = await ctx.pool.query<{ status: string; tolerance_minutes: number }>(
      `SELECT status, tolerance_minutes FROM habits WHERE id = $1`,
      [habit.id],
    );
    expect(stored.rows[0]?.status).toBe("pending");
    expect(stored.rows[0]?.tolerance_minutes).toBe(30);
  });

  it("U04-X3 refuses coach B validating a habit from group A", async () => {
    const habit = await proposeHabit(ctx, cookieMemberA, {
      domain: "Travail",
      name: "Revue du jour",
      type: "boolean",
    });

    const attempt = await ctx.app.inject({
      method: "POST",
      url: `/api/habits/${habit.id}/validate`,
      headers: { origin: TEST_ORIGIN, cookie: cookieCoachB, "content-type": "application/json" },
      payload: {},
    });
    expect(attempt.statusCode).toBe(404);

    const stored = await ctx.pool.query<{ status: string }>(`SELECT status FROM habits WHERE id = $1`, [habit.id]);
    expect(stored.rows[0]?.status).toBe("pending");
  });

  it("U04-X4 refuses a negative tolerance", async () => {
    const habit = await proposeHabit(ctx, cookieMemberA, {
      domain: "Sommeil",
      name: "Sieste",
      type: "time",
      targetTime: "14:00",
    });

    const attempt = await ctx.app.inject({
      method: "POST",
      url: `/api/habits/${habit.id}/validate`,
      headers: { origin: TEST_ORIGIN, cookie: cookieCoachA, "content-type": "application/json" },
      payload: { toleranceMinutes: -10 },
    });
    expect(attempt.statusCode).toBe(400);

    const stored = await ctx.pool.query<{ status: string; tolerance_minutes: number }>(
      `SELECT status, tolerance_minutes FROM habits WHERE id = $1`,
      [habit.id],
    );
    expect(stored.rows[0]?.status).toBe("pending");
    expect(stored.rows[0]?.tolerance_minutes).toBe(30);
  });

  it("lets the member delete a rejected habit and refuses other deletions", async () => {
    const habit = await proposeHabit(ctx, cookieMemberA, {
      domain: "Sport",
      name: "À retirer",
      type: "boolean",
    });
    const rejected = await ctx.app.inject({
      method: "POST",
      url: `/api/habits/${habit.id}/reject`,
      headers: { origin: TEST_ORIGIN, cookie: cookieCoachA, "content-type": "application/json" },
      payload: {},
    });
    expect(rejected.statusCode).toBe(200);

    const pending = await proposeHabit(ctx, cookieMemberA, {
      domain: "Sport",
      name: "Encore en attente",
      type: "boolean",
    });
    const deletePending = await ctx.app.inject({
      method: "DELETE",
      url: `/api/habits/${pending.id}`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA },
    });
    expect(deletePending.statusCode).toBe(409);

    const otherMember = await ctx.app.inject({
      method: "DELETE",
      url: `/api/habits/${habit.id}`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA2 },
    });
    expect(otherMember.statusCode).toBe(404);

    const deleted = await ctx.app.inject({
      method: "DELETE",
      url: `/api/habits/${habit.id}`,
      headers: { origin: TEST_ORIGIN, cookie: cookieMemberA },
    });
    expect(deleted.statusCode).toBe(204);

    const stored = await ctx.pool.query(`SELECT id FROM habits WHERE id = $1`, [habit.id]);
    expect(stored.rowCount).toBe(0);
  });

  it("refuses a member reading another member habits and hides group isolation", async () => {
    const memberRead = await ctx.app.inject({
      method: "GET",
      url: `/api/members/${memberAId}/habits`,
      headers: { cookie: cookieMemberA2 },
    });
    expect(memberRead.statusCode).toBe(403);

    const coachBReject = await ctx.app.inject({
      method: "POST",
      url: `/api/habits/${(await proposeHabit(ctx, cookieMemberA, { domain: "Test", name: "Isolement", type: "boolean" })).id}/reject`,
      headers: { origin: TEST_ORIGIN, cookie: cookieCoachB, "content-type": "application/json" },
      payload: {},
    });
    expect(coachBReject.statusCode).toBe(404);
  });
});

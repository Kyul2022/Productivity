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

const WEDNESDAY = "2026-12-23T18:30:00.000Z";
const THURSDAY_0859 = "2026-12-24T07:59:00.000Z";
const THURSDAY_0900 = "2026-12-24T08:00:00.000Z";
const FRIDAY_0000 = "2026-12-24T23:00:00.000Z";
const SUNDAY_2359 = "2026-12-27T22:59:00.000Z";
const MONDAY_0000 = "2026-12-27T23:00:00.000Z";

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

async function proposeAndValidate(ctx: TestApp, memberCookie: string, coachCookie: string, name: string) {
  const created = await ctx.app.inject({
    method: "POST",
    url: "/api/habits",
    headers: { origin: TEST_ORIGIN, cookie: memberCookie, "content-type": "application/json" },
    payload: { domain: "Santé", name, type: "boolean" },
  });
  expect(created.statusCode).toBe(201);
  const validated = await ctx.app.inject({
    method: "POST",
    url: `/api/habits/${created.json().id}/validate`,
    headers: { origin: TEST_ORIGIN, cookie: coachCookie, "content-type": "application/json" },
    payload: {},
  });
  expect(validated.statusCode).toBe(200);
  return created.json().id as string;
}

async function submitToday(ctx: TestApp, cookie: string, habitId: string, now: string) {
  const saved = await ctx.app.inject({
    method: "PUT",
    url: `/api/reports/today/entries/${habitId}`,
    headers: {
      origin: TEST_ORIGIN,
      cookie,
      "content-type": "application/json",
      "x-achieve-now": now,
    },
    payload: { booleanValue: true },
  });
  expect(saved.statusCode).toBe(200);
  const submitted = await ctx.app.inject({
    method: "POST",
    url: "/api/reports/today/submit",
    headers: {
      origin: TEST_ORIGIN,
      cookie,
      "content-type": "application/json",
      "x-achieve-now": now,
    },
    payload: {},
  });
  expect(submitted.statusCode).toBe(200);
}

async function backdateGroup(ctx: TestApp, iso: string) {
  await ctx.pool.query(`UPDATE groups SET created_at = $1`, [iso]);
  await ctx.pool.query(`UPDATE users SET created_at = $1`, [iso]);
}

function badgeOn(
  body: { members: Array<{ displayName: string; badges: Array<{ date: string; punctuality: string | null }> }> },
  name: string,
  date: string,
) {
  return body.members.find((member) => member.displayName === name)?.badges.find((badge) => badge.date === date)
    ?.punctuality;
}

describe("U08 integration", () => {
  let ctx: TestApp;
  let cookieCoachA = "";
  let cookieCoachB = "";
  let cookieMemberA = "";
  let cookieMemberA2 = "";
  let cookieMemberB = "";
  let memberAId = "";
  let memberBId = "";
  let habitA = "";

  beforeAll(async () => {
    ctx = await startTestApp();
    expect((await registerCoach(ctx.app, coachA, TEST_ORIGIN, "10.0.8.1")).statusCode).toBe(201);
    cookieCoachA = await loginCookie(ctx, coachA.phone, coachA.pin, "10.0.8.2");
    expect((await registerCoach(ctx.app, coachB, TEST_ORIGIN, "10.0.8.3")).statusCode).toBe(201);
    cookieCoachB = await loginCookie(ctx, coachB.phone, coachB.pin, "10.0.8.4");

    const joinedA = await inviteAndJoin(ctx, cookieCoachA, memberA);
    cookieMemberA = joinedA.cookie;
    memberAId = joinedA.id;
    const joinedA2 = await inviteAndJoin(ctx, cookieCoachA, memberA2);
    cookieMemberA2 = joinedA2.cookie;
    const joinedB = await inviteAndJoin(ctx, cookieCoachB, memberB);
    cookieMemberB = joinedB.cookie;
    memberBId = joinedB.id;

    habitA = await proposeAndValidate(ctx, cookieMemberA, cookieCoachA, "Eau A");
    await proposeAndValidate(ctx, cookieMemberA2, cookieCoachA, "Eau A2");
    await proposeAndValidate(ctx, cookieMemberB, cookieCoachB, "Eau B");
    await backdateGroup(ctx, "2026-12-14T08:00:00.000Z");
  });

  afterAll(async () => {
    await stopTestApp(ctx);
  });

  it("U08-I1 refuses a member who asks for the group tracker", async () => {
    await submitToday(ctx, cookieMemberA, habitA, WEDNESDAY);

    const tracker = await ctx.app.inject({
      method: "GET",
      url: "/api/tracker",
      headers: { cookie: cookieMemberA, "x-achieve-now": WEDNESDAY },
    });
    expect(tracker.statusCode).toBe(403);
    expect(tracker.json().members).toBeUndefined();
    expect(tracker.json().days).toBeUndefined();
  });

  it("U08-I2 lets a coach see only the names and badges of their group", async () => {
    const tracker = await ctx.app.inject({
      method: "GET",
      url: "/api/tracker",
      headers: { cookie: cookieCoachA, "x-achieve-now": WEDNESDAY },
    });
    expect(tracker.statusCode).toBe(200);
    const body = tracker.json();
    expect(body.weekStart).toBe("2026-12-21");
    expect(body.days).toEqual([
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
      "2026-12-27",
    ]);
    const names = body.members.map((member: { displayName: string }) => member.displayName);
    expect(names).toEqual(["Membre A", "Membre A2"]);
    expect(names).not.toContain("Membre B");
    expect(badgeOn(body, "Membre A", "2026-12-23")).toBe("on_time");
    expect(badgeOn(body, "Membre A2", "2026-12-23")).toBeNull();
    expect(JSON.stringify(body)).not.toMatch(/score|habits|quantityValue|entries|phone/i);
    expect(body.members.some((member: { id: string }) => member.id === memberBId)).toBe(false);
  });

  it("U08-I3 switches week at Sunday 23:59 and Monday 00:00 Douala", async () => {
    const sunday = await ctx.app.inject({
      method: "GET",
      url: "/api/tracker",
      headers: { cookie: cookieCoachA, "x-achieve-now": SUNDAY_2359 },
    });
    expect(sunday.statusCode).toBe(200);
    expect(sunday.json().weekStart).toBe("2026-12-21");
    expect(sunday.json().weekEnd).toBe("2026-12-27");

    const monday = await ctx.app.inject({
      method: "GET",
      url: "/api/tracker",
      headers: { cookie: cookieCoachA, "x-achieve-now": MONDAY_0000 },
    });
    expect(monday.statusCode).toBe(200);
    expect(monday.json().weekStart).toBe("2026-12-28");
    expect(monday.json().previousWeek).toBe("2026-12-21");
  });

  it("shows 08:59, 09:00 and 00:00 badges and can open a past week", async () => {
    const onTime = await ctx.app.inject({
      method: "GET",
      url: "/api/tracker?week=2026-12-23",
      headers: { cookie: cookieCoachA, "x-achieve-now": THURSDAY_0859 },
    });
    expect(badgeOn(onTime.json(), "Membre A2", "2026-12-23")).toBeNull();
    expect(badgeOn(onTime.json(), "Membre A", "2026-12-23")).toBe("on_time");

    const lateView = await ctx.app.inject({
      method: "GET",
      url: "/api/tracker",
      headers: { cookie: cookieCoachA, "x-achieve-now": THURSDAY_0900 },
    });
    expect(badgeOn(lateView.json(), "Membre A", "2026-12-23")).toBe("on_time");
    expect(badgeOn(lateView.json(), "Membre A2", "2026-12-23")).toBe("late");

    const missedView = await ctx.app.inject({
      method: "GET",
      url: "/api/tracker?week=2026-12-21",
      headers: { cookie: cookieCoachA, "x-achieve-now": FRIDAY_0000 },
    });
    expect(missedView.statusCode).toBe(200);
    expect(missedView.json().weekStart).toBe("2026-12-21");
    expect(badgeOn(missedView.json(), "Membre A2", "2026-12-23")).toBe("missed");

    const previous = await ctx.app.inject({
      method: "GET",
      url: "/api/tracker?week=2026-12-14",
      headers: { cookie: cookieCoachA, "x-achieve-now": WEDNESDAY },
    });
    expect(previous.statusCode).toBe(200);
    expect(previous.json().weekStart).toBe("2026-12-14");
    expect(previous.json().previousWeek).toBeNull();
  });

  it("U08-X1 refuses a member who reads another member habits", async () => {
    const habits = await ctx.app.inject({
      method: "GET",
      url: `/api/members/${memberAId}/habits`,
      headers: { cookie: cookieMemberA2 },
    });
    expect(habits.statusCode).toBe(403);
    expect(habits.json().habits).toBeUndefined();
  });

  it("U08-X2 hides another group tracker and member", async () => {
    const coachAOnB = await ctx.app.inject({
      method: "GET",
      url: `/api/members/${memberBId}/habits`,
      headers: { cookie: cookieCoachA, "x-achieve-now": WEDNESDAY },
    });
    expect(coachAOnB.statusCode).toBe(404);

    const memberAOnB = await ctx.app.inject({
      method: "GET",
      url: `/api/groups/${(await ctx.app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie: cookieCoachB } })).json().group.id}`,
      headers: { cookie: cookieMemberA },
    });
    expect(memberAOnB.statusCode).toBe(404);

    const trackerA = await ctx.app.inject({
      method: "GET",
      url: "/api/tracker",
      headers: { cookie: cookieCoachA, "x-achieve-now": WEDNESDAY },
    });
    const trackerB = await ctx.app.inject({
      method: "GET",
      url: "/api/tracker",
      headers: { cookie: cookieCoachB, "x-achieve-now": WEDNESDAY },
    });
    expect(trackerA.json().members.map((member: { displayName: string }) => member.displayName)).toEqual([
      "Membre A",
      "Membre A2",
    ]);
    expect(trackerB.json().members.map((member: { displayName: string }) => member.displayName)).toEqual(["Membre B"]);
    expect(cookieMemberB).toBeTruthy();
  });

  it("U08-X3 refuses a member who tries to read the tracker payload", async () => {
    const tracker = await ctx.app.inject({
      method: "GET",
      url: "/api/tracker?week=2026-12-21",
      headers: { cookie: cookieMemberA, "x-achieve-now": WEDNESDAY },
    });
    expect(tracker.statusCode).toBe(403);
    expect(tracker.json().members).toBeUndefined();
    expect(JSON.stringify(tracker.json())).not.toMatch(/Membre A2|on_time|score|habits/i);
  });
});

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

describe("U02 integration", () => {
  let ctx: TestApp;

  beforeAll(async () => {
    ctx = await startTestApp();
  });

  afterAll(async () => {
    await stopTestApp(ctx);
  });

  it("U02-X9 starts with no coach even if legacy env vars are present", async () => {
    process.env.COACH_PHONE = "+237600000000";
    process.env.COACH_INITIAL_PIN = "999999";
    const coaches = await ctx.pool.query(`SELECT id FROM users WHERE role = 'coach'`);
    expect(coaches.rowCount).toBe(0);
  });

  it("U02-I1 registers a coach, creates the group and opens a session", async () => {
    const response = await registerCoach(ctx.app, coachA, TEST_ORIGIN, "203.0.113.11");
    expect(response.statusCode).toBe(201);
    const cookie = response.cookies.find((item) => item.name === "achieve_session");
    expect(cookie).toBeTruthy();
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.secure).toBe(true);
    expect(cookie?.sameSite?.toLowerCase()).toBe("lax");

    const me = await ctx.app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: cookieHeader(response) },
    });
    expect(me.statusCode).toBe(200);
    const body = me.json();
    expect(body.role).toBe("coach");
    expect(body.displayName).toBe("Coach A");
    expect(body.group?.id).toBeTruthy();
    expect(JSON.stringify(body)).not.toContain(coachA.pin);
    expect(JSON.stringify(body).toLowerCase()).not.toContain("pin_hash");
  });

  it("U02-I2 logs the coach in after logout", async () => {
    const firstLogin = await login(ctx.app, coachA.phone, coachA.pin, TEST_ORIGIN, "203.0.113.12");
    await ctx.app.inject({
      method: "POST",
      url: "/api/auth/logout",
      headers: { origin: TEST_ORIGIN, cookie: cookieHeader(firstLogin) },
    });

    const response = await login(ctx.app, coachA.phone, coachA.pin, TEST_ORIGIN, "203.0.113.12");
    expect(response.statusCode).toBe(200);
    const me = await ctx.app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: cookieHeader(response) },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json().role).toBe("coach");
    expect(me.json().group?.id).toBeTruthy();
  });

  it("U02-I3 logout revokes the session", async () => {
    const logged = await login(ctx.app, coachA.phone, coachA.pin, TEST_ORIGIN, "203.0.113.13");
    const cookie = cookieHeader(logged);

    const logout = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/logout",
      headers: { origin: TEST_ORIGIN, cookie },
    });
    expect(logout.statusCode).toBe(204);

    const me = await ctx.app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie },
    });
    expect(me.statusCode).toBe(401);
  });

  it("refuses logout when Origin is missing, null or foreign", async () => {
    const logged = await login(ctx.app, coachA.phone, coachA.pin, TEST_ORIGIN, "203.0.113.31");
    const cookie = cookieHeader(logged);

    const missing = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/logout",
      headers: { cookie },
    });
    expect(missing.statusCode).toBe(403);
    expect(missing.json().message).toBe("Requête refusée");

    const nullOrigin = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/logout",
      headers: { origin: "null", cookie },
    });
    expect(nullOrigin.statusCode).toBe(403);

    const foreign = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/logout",
      headers: { origin: "http://evil.example", cookie },
    });
    expect(foreign.statusCode).toBe(403);

    const me = await ctx.app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie },
    });
    expect(me.statusCode).toBe(200);
  });

  it("U02-I4 uses the same message for a wrong PIN and an unknown number", async () => {
    const wrongPin = await login(ctx.app, coachA.phone, "000000", TEST_ORIGIN, "203.0.113.14");
    const unknown = await login(ctx.app, "699999999", "000000", TEST_ORIGIN, "203.0.113.14");

    expect(wrongPin.statusCode).toBe(401);
    expect(unknown.statusCode).toBe(401);
    expect(wrongPin.json()).toEqual(unknown.json());
    expect(wrongPin.json().message).toBe("Téléphone ou PIN incorrect.");
  });

  it("U02-I5 refuses even the correct PIN during the pause", async () => {
    const phone = "677777777";
    for (let i = 0; i < 5; i += 1) {
      const failed = await login(ctx.app, phone, "000000", TEST_ORIGIN, "203.0.113.15");
      expect(failed.statusCode).toBe(401);
    }

    const paused = await login(ctx.app, phone, "123456", TEST_ORIGIN, "203.0.113.15");
    expect(paused.statusCode).toBe(429);
    expect(paused.cookies.find((item) => item.name === "achieve_session")).toBeUndefined();
  });

  it("U02-I6 lets a second coach create another group", async () => {
    const first = await ctx.pool.query<{ group_id: string }>(
      `SELECT group_id FROM users WHERE phone_e164 = $1`,
      ["+237611111111"],
    );
    const response = await registerCoach(ctx.app, coachB, TEST_ORIGIN, "203.0.113.16");
    expect(response.statusCode).toBe(201);
    expect(response.json().role).toBe("coach");
    expect(response.json().group.id).toBeTruthy();
    expect(response.json().group.id).not.toBe(first.rows[0]?.group_id);
  });

  it("U02-X1 refuses PIN brute force and never opens a session", async () => {
    const phone = "666666666";
    const statuses: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      const response = await login(ctx.app, phone, "111111", TEST_ORIGIN, "203.0.113.17");
      statuses.push(response.statusCode);
      expect(response.cookies.find((item) => item.name === "achieve_session")).toBeUndefined();
    }
    expect(statuses.slice(0, 5).every((status) => status === 401)).toBe(true);
    expect(statuses[5]).toBe(429);
  });

  it("U02-X2 keeps unknown numbers and wrong PINs indistinguishable", async () => {
    const startWrong = Date.now();
    const wrongPin = await login(ctx.app, coachA.phone, "222222", TEST_ORIGIN, "203.0.113.18");
    const wrongMs = Date.now() - startWrong;

    const startUnknown = Date.now();
    const unknown = await login(ctx.app, "655555555", "222222", TEST_ORIGIN, "203.0.113.19");
    const unknownMs = Date.now() - startUnknown;

    expect(wrongPin.statusCode).toBe(unknown.statusCode);
    expect(wrongPin.json()).toEqual(unknown.json());
    const slower = Math.max(wrongMs, unknownMs);
    const faster = Math.max(1, Math.min(wrongMs, unknownMs));
    expect(slower / faster).toBeLessThan(5);
  });

  it("U02-X3 rejects a replayed cookie after logout", async () => {
    const logged = await login(ctx.app, coachA.phone, coachA.pin, TEST_ORIGIN, "203.0.113.20");
    const cookie = cookieHeader(logged);
    await ctx.app.inject({
      method: "POST",
      url: "/api/auth/logout",
      headers: { origin: TEST_ORIGIN, cookie },
    });

    const replay = await ctx.app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie },
    });
    expect(replay.statusCode).toBe(401);
  });

  it("U02-X5 never returns the PIN or its hash", async () => {
    const registered = await registerCoach(
      ctx.app,
      { displayName: "Coach C", phone: "633333333", pin: "112233" },
      TEST_ORIGIN,
      "203.0.113.21",
    );
    const logged = await login(ctx.app, "633333333", "112233", TEST_ORIGIN, "203.0.113.21");
    const me = await ctx.app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: cookieHeader(logged) },
    });
    for (const payload of [registered.body, logged.body, me.body]) {
      expect(payload).not.toContain("112233");
      expect(payload.toLowerCase()).not.toContain("pin_hash");
      expect(payload).not.toContain("$argon2");
    }
  });

  it("U02-X6 hides group A from coach B", async () => {
    const coachAMe = await ctx.app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: {
        cookie: cookieHeader(await login(ctx.app, coachA.phone, coachA.pin, TEST_ORIGIN, "203.0.113.22")),
      },
    });
    const groupA = coachAMe.json().group.id as string;

    const loggedB = await login(ctx.app, coachB.phone, coachB.pin, TEST_ORIGIN, "203.0.113.23");
    const probe = await ctx.app.inject({
      method: "GET",
      url: `/api/groups/${groupA}`,
      headers: { cookie: cookieHeader(loggedB) },
    });
    expect(probe.statusCode).toBe(404);
    expect(probe.body).not.toContain(groupA);
  });

  it("U02-X7 refuses a second registration with the same phone", async () => {
    const before = await ctx.pool.query(`SELECT id FROM groups`);
    const response = await registerCoach(
      ctx.app,
      { displayName: "Autre", phone: coachA.phone, pin: "000000" },
      TEST_ORIGIN,
      "203.0.113.24",
    );
    expect(response.statusCode).toBe(409);
    const after = await ctx.pool.query(`SELECT id FROM groups`);
    expect(after.rowCount).toBe(before.rowCount);
    const users = await ctx.pool.query(`SELECT id FROM users WHERE phone_e164 = $1`, ["+237611111111"]);
    expect(users.rowCount).toBe(1);
  });

  it("U02-X10 refuses a registration that breaks the business rules", async () => {
    const before = await ctx.pool.query(`SELECT id FROM users`);
    const shortPin = await registerCoach(
      ctx.app,
      { displayName: "Coach E", phone: "655551111", pin: "12345" },
      TEST_ORIGIN,
      "203.0.113.26",
    );
    expect(shortPin.statusCode).toBe(400);
    expect(shortPin.json().fields.pin).toBe("Le PIN doit contenir exactement 6 chiffres.");

    const badPhone = await registerCoach(
      ctx.app,
      { displayName: "Coach E", phone: "123", pin: "123456" },
      TEST_ORIGIN,
      "203.0.113.26",
    );
    expect(badPhone.statusCode).toBe(400);
    expect(badPhone.json().fields.phone).toBeTruthy();

    const emptyName = await registerCoach(
      ctx.app,
      { displayName: "  ", phone: "655551111", pin: "123456" },
      TEST_ORIGIN,
      "203.0.113.26",
    );
    expect(emptyName.statusCode).toBe(400);
    expect(emptyName.json().fields.displayName).toBeTruthy();

    const after = await ctx.pool.query(`SELECT id FROM users`);
    expect(after.rowCount).toBe(before.rowCount);
    expect(shortPin.cookies.find((item) => item.name === "achieve_session")).toBeUndefined();
  });

  it("U02-X8 never creates a member through coach registration", async () => {
    const response = await registerCoach(
      ctx.app,
      { displayName: "Coach D", phone: "644444444", pin: "445566", role: "member" },
      TEST_ORIGIN,
      "203.0.113.25",
    );
    expect(response.statusCode).toBe(201);
    expect(response.json().role).toBe("coach");
    const row = await ctx.pool.query<{ role: string }>(`SELECT role FROM users WHERE phone_e164 = $1`, [
      "+237644444444",
    ]);
    expect(row.rows[0]?.role).toBe("coach");
  });
});

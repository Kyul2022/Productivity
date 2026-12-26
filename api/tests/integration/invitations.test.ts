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

function tokenFromUrl(url: string): string {
  const parts = url.split("/invitation/");
  return parts[1] ?? "";
}

async function coachCookie(ctx: TestApp, phone: string, pin: string, ip: string) {
  const response = await login(ctx.app, phone, pin, TEST_ORIGIN, ip);
  expect(response.statusCode).toBe(200);
  return cookieHeader(response);
}

describe("U01 integration", () => {
  let ctx: TestApp;
  let cookieA = "";
  let cookieB = "";
  let joinUrl = "";
  let joinToken = "";
  let memberCookie = "";
  let memberId = "";

  beforeAll(async () => {
    ctx = await startTestApp();
    expect((await registerCoach(ctx.app, coachA, TEST_ORIGIN, "203.0.113.31")).statusCode).toBe(201);
    expect((await registerCoach(ctx.app, coachB, TEST_ORIGIN, "203.0.113.32")).statusCode).toBe(201);
    cookieA = await coachCookie(ctx, coachA.phone, coachA.pin, "203.0.113.31");
    cookieB = await coachCookie(ctx, coachB.phone, coachB.pin, "203.0.113.32");
  });

  afterAll(async () => {
    await stopTestApp(ctx);
  });

  it("U01-I1 lets the coach create a unique invitation and stores only the hash", async () => {
    const response = await ctx.app.inject({
      method: "POST",
      url: "/api/invitations",
      headers: { origin: TEST_ORIGIN, cookie: cookieA },
    });
    expect(response.statusCode).toBe(201);
    joinUrl = response.json().url as string;
    joinToken = tokenFromUrl(joinUrl);
    expect(joinUrl).toContain("/invitation/");
    expect(joinToken.length).toBeGreaterThan(20);

    const stored = await ctx.pool.query<{ token_hash: string }>(`SELECT token_hash FROM invitations`);
    expect(stored.rowCount).toBe(1);
    expect(stored.rows[0]?.token_hash).not.toBe(joinToken);
    const dump = await ctx.pool.query(`SELECT * FROM invitations`);
    expect(JSON.stringify(dump.rows)).not.toContain(joinToken);
  });

  it("U01-I2 lets the invited member choose a name and PIN and join the coach group", async () => {
    const preview = await ctx.app.inject({ method: "GET", url: `/api/invitations/${joinToken}` });
    expect(preview.statusCode).toBe(200);
    expect(preview.json()).toEqual({ usable: true, purpose: "join" });
    expect(JSON.stringify(preview.json())).not.toContain(coachA.phone);

    const accepted = await ctx.app.inject({
      method: "POST",
      url: `/api/invitations/${joinToken}/accept`,
      headers: { origin: TEST_ORIGIN, "content-type": "application/json" },
      payload: memberA,
    });
    expect(accepted.statusCode).toBe(201);
    expect(accepted.json().role).toBe("member");
    expect(accepted.json().displayName).toBe("Membre A");
    memberCookie = cookieHeader(accepted);
    memberId = accepted.json().id as string;

    const me = await ctx.app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: memberCookie },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json().role).toBe("member");

    const coachMe = await ctx.app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: cookieA },
    });
    expect(me.json().group.id).toBe(coachMe.json().group.id);

    const row = await ctx.pool.query<{ status: string; role: string }>(
      `SELECT status, role FROM users WHERE id = $1`,
      [memberId],
    );
    expect(row.rows[0]).toEqual({ status: "active", role: "member" });
  });

  it("U01-I3 lets the coach reset a member PIN so the old PIN no longer works", async () => {
    const created = await ctx.app.inject({
      method: "POST",
      url: `/api/members/${memberId}/pin-reset`,
      headers: { origin: TEST_ORIGIN, cookie: cookieA },
    });
    expect(created.statusCode).toBe(201);
    const resetToken = tokenFromUrl(created.json().url as string);

    const preview = await ctx.app.inject({ method: "GET", url: `/api/invitations/${resetToken}` });
    expect(preview.statusCode).toBe(200);
    expect(preview.json().purpose).toBe("pin_reset");

    const accepted = await ctx.app.inject({
      method: "POST",
      url: `/api/invitations/${resetToken}/accept`,
      headers: { origin: TEST_ORIGIN, "content-type": "application/json" },
      payload: { pin: "222222" },
    });
    expect(accepted.statusCode).toBe(200);
    const cleared = accepted.cookies.find((item) => item.name === "achieve_session");
    expect(!cleared || cleared.value === "").toBe(true);

    const staleSession = await ctx.app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: memberCookie },
    });
    expect(staleSession.statusCode).toBe(401);

    const oldPin = await login(ctx.app, memberA.phone, memberA.pin, TEST_ORIGIN, "203.0.113.33");
    expect(oldPin.statusCode).toBe(401);

    const newPin = await login(ctx.app, memberA.phone, "222222", TEST_ORIGIN, "203.0.113.33");
    expect(newPin.statusCode).toBe(200);
  });

  it("U01-X1 refuses a second acceptance of the same link", async () => {
    const reused = await ctx.app.inject({
      method: "POST",
      url: `/api/invitations/${joinToken}/accept`,
      headers: { origin: TEST_ORIGIN, "content-type": "application/json" },
      payload: { displayName: "Autre", phone: "644444444", pin: "333333" },
    });
    expect(reused.statusCode).toBe(404);
    const users = await ctx.pool.query(`SELECT id FROM users WHERE phone_e164 = $1`, ["+237644444444"]);
    expect(users.rowCount).toBe(0);
  });

  it("U01-X2 refuses a guessed or truncated token without creating an account", async () => {
    const before = await ctx.pool.query(`SELECT id FROM users`);
    for (const token of ["abc", "not-a-real-token", joinToken.slice(0, 8)]) {
      const preview = await ctx.app.inject({ method: "GET", url: `/api/invitations/${token}` });
      expect(preview.statusCode).toBe(404);
      const accepted = await ctx.app.inject({
        method: "POST",
        url: `/api/invitations/${token}/accept`,
        headers: { origin: TEST_ORIGIN, "content-type": "application/json" },
        payload: { displayName: "Intrus", phone: "655555555", pin: "444444" },
      });
      expect(accepted.statusCode).toBe(404);
    }
    const after = await ctx.pool.query(`SELECT id FROM users`);
    expect(after.rowCount).toBe(before.rowCount);
  });

  it("U01-X3 refuses an expired invitation", async () => {
    const created = await ctx.app.inject({
      method: "POST",
      url: "/api/invitations",
      headers: { origin: TEST_ORIGIN, cookie: cookieA },
    });
    const token = tokenFromUrl(created.json().url as string);
    await ctx.pool.query(`UPDATE invitations SET expires_at = now() - interval '1 minute' WHERE token_hash IS NOT NULL AND used_at IS NULL`);

    const preview = await ctx.app.inject({ method: "GET", url: `/api/invitations/${token}` });
    expect(preview.statusCode).toBe(404);
    const accepted = await ctx.app.inject({
      method: "POST",
      url: `/api/invitations/${token}/accept`,
      headers: { origin: TEST_ORIGIN, "content-type": "application/json" },
      payload: { displayName: "Trop tard", phone: "666666666", pin: "555555" },
    });
    expect(accepted.statusCode).toBe(404);
    const users = await ctx.pool.query(`SELECT id FROM users WHERE phone_e164 = $1`, ["+237666666666"]);
    expect(users.rowCount).toBe(0);
  });

  it("U01-X4 refuses invitation creation by a member", async () => {
    const memberLogin = await login(ctx.app, memberA.phone, "222222", TEST_ORIGIN, "203.0.113.34");
    const response = await ctx.app.inject({
      method: "POST",
      url: "/api/invitations",
      headers: { origin: TEST_ORIGIN, cookie: cookieHeader(memberLogin) },
    });
    expect(response.statusCode).toBe(403);
  });

  it("U01-X5 never stores the invitation token in clear", async () => {
    const rows = await ctx.pool.query(`SELECT token_hash FROM invitations`);
    const hashes = rows.rows.map((row) => JSON.stringify(row)).join("\n");
    expect(hashes).not.toContain(joinToken);
    const all = await ctx.pool.query(`SELECT * FROM invitations`);
    expect(JSON.stringify(all.rows)).not.toContain(joinToken);
  });

  it("U01-X6 hides a group A member from coach B PIN reset", async () => {
    const before = await ctx.pool.query<{ pin_hash: string }>(`SELECT pin_hash FROM users WHERE id = $1`, [memberId]);
    const response = await ctx.app.inject({
      method: "POST",
      url: `/api/members/${memberId}/pin-reset`,
      headers: { origin: TEST_ORIGIN, cookie: cookieB },
    });
    expect(response.statusCode).toBe(404);
    expect(response.body).not.toContain(memberId);
    const after = await ctx.pool.query<{ pin_hash: string }>(`SELECT pin_hash FROM users WHERE id = $1`, [memberId]);
    expect(after.rows[0]?.pin_hash).toBe(before.rows[0]?.pin_hash);

    const loginStillWorks = await login(ctx.app, memberA.phone, "222222", TEST_ORIGIN, "203.0.113.35");
    expect(loginStillWorks.statusCode).toBe(200);
  });

  it("U01-X7 keeps the invited member out of group B", async () => {
    const membersB = await ctx.app.inject({
      method: "GET",
      url: "/api/members",
      headers: { cookie: cookieB },
    });
    expect(membersB.statusCode).toBe(200);
    expect(membersB.json().members).toEqual([]);

    const membersA = await ctx.app.inject({
      method: "GET",
      url: "/api/members",
      headers: { cookie: cookieA },
    });
    expect(membersA.json().members.some((member: { id: string }) => member.id === memberId)).toBe(true);
  });
});

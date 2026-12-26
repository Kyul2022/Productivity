import { describe, expect, it } from "vitest";
import {
  createInvitationToken,
  hashInvitationToken,
  invitationExpiresAt,
  invitationTokenByteLength,
  INVITATION_TOKEN_BYTES,
  INVITATION_TTL_MS,
  isInvitationExpired,
  isInvitationUsable,
} from "../../src/invitation.js";

describe("U01 unit", () => {
  it("U01-U1 creates a 32-byte token and stores only its hash", () => {
    const first = createInvitationToken();
    const second = createInvitationToken();
    const secret = "unit-test-secret";

    expect(INVITATION_TOKEN_BYTES).toBe(32);
    expect(invitationTokenByteLength(first)).toBe(32);
    expect(invitationTokenByteLength(second)).toBe(32);
    expect(first).not.toBe(second);

    const hash = hashInvitationToken(first, secret);
    expect(hash).not.toBe(first);
    expect(hash).toHaveLength(64);
    expect(hashInvitationToken(first, secret)).toBe(hash);
    expect(hashInvitationToken(second, secret)).not.toBe(hash);
  });

  it("U01-U2 treats an expired or already used link as unusable", () => {
    const now = new Date("2026-12-26T12:00:00.000Z");
    const expiresAt = invitationExpiresAt(now);
    expect(expiresAt.getTime() - now.getTime()).toBe(INVITATION_TTL_MS);
    expect(isInvitationExpired(expiresAt, now)).toBe(false);
    expect(isInvitationUsable({ expiresAt, usedAt: null }, now)).toBe(true);

    const expiredAt = new Date(now.getTime() - 1);
    expect(isInvitationExpired(expiredAt, now)).toBe(true);
    expect(isInvitationUsable({ expiresAt: expiredAt, usedAt: null }, now)).toBe(false);
    expect(isInvitationUsable({ expiresAt, usedAt: now }, now)).toBe(false);
  });
});

import { createHmac, randomBytes } from "node:crypto";

export const INVITATION_TOKEN_BYTES = 32;
export const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type InvitationPurpose = "join" | "pin_reset";

export function createInvitationToken(): string {
  return randomBytes(INVITATION_TOKEN_BYTES).toString("base64url");
}

export function invitationTokenByteLength(token: string): number {
  try {
    return Buffer.from(token, "base64url").length;
  } catch {
    return 0;
  }
}

export function hashInvitationToken(token: string, secret: string): string {
  return createHmac("sha256", secret).update(token).digest("hex");
}

export function invitationExpiresAt(now: Date = new Date()): Date {
  return new Date(now.getTime() + INVITATION_TTL_MS);
}

export function isInvitationExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export function isInvitationUsable(
  invitation: { expiresAt: Date; usedAt: Date | null },
  now: Date = new Date(),
): boolean {
  return invitation.usedAt === null && !isInvitationExpired(invitation.expiresAt, now);
}

export function invitationUrl(origin: string, token: string): string {
  return `${origin.replace(/\/$/, "")}/invitation/${token}`;
}

import { describe, expect, it } from "vitest";
import { isLoginPaused, MAX_LOGIN_FAILURES } from "../../src/loginLimit.js";
import { hashPin, isArgon2idHash, verifyPin } from "../../src/pin.js";
import { normalizePhone } from "../../src/phone.js";
import { coachRegistrationFieldErrors, validateCoachRegistration } from "../../src/register.js";

describe("U02 unit", () => {
  it("U02-U1 hashes the PIN with argon2id and never stores it in clear", async () => {
    const pin = "123456";
    const first = await hashPin(pin);
    const second = await hashPin(pin);

    expect(first).not.toBe(pin);
    expect(second).not.toBe(pin);
    expect(first).not.toBe(second);
    expect(isArgon2idHash(first)).toBe(true);
    expect(isArgon2idHash(second)).toBe(true);
    expect(await verifyPin(first, pin)).toBe(true);
    expect(await verifyPin(first, "000000")).toBe(false);
  });

  it("U02-U2 treats local and E.164 Cameroon numbers as the same account", () => {
    expect(normalizePhone("611111111")).toBe("+237611111111");
    expect(normalizePhone("+237611111111")).toBe("+237611111111");
    expect(normalizePhone("611111111")).toBe(normalizePhone("+237611111111"));
  });

  it("U02-U3 pauses after the fifth failure", () => {
    expect(MAX_LOGIN_FAILURES).toBe(5);
    expect(isLoginPaused(4)).toBe(false);
    expect(isLoginPaused(5)).toBe(true);
  });

  it("U02-U4 accepts a complete coach registration and rejects a short PIN or empty name", () => {
    expect(
      validateCoachRegistration({
        displayName: "Amina",
        phone: "611111111",
        pin: "123456",
      }),
    ).toEqual({
      displayName: "Amina",
      phoneE164: "+237611111111",
      pin: "123456",
    });
    expect(validateCoachRegistration({ displayName: "Amina", phone: "611111111", pin: "123" })).toBeNull();
    expect(validateCoachRegistration({ displayName: "  ", phone: "611111111", pin: "123456" })).toBeNull();
    expect(coachRegistrationFieldErrors({ displayName: "Amina", phone: "611111111", pin: "12345" }).pin).toBe(
      "Le PIN doit contenir exactement 6 chiffres.",
    );
  });
});

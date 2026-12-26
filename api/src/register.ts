import { isValidPin } from "./pin.js";
import { normalizePhone } from "./phone.js";

export const MAX_DISPLAY_NAME_LENGTH = 80;

export type CoachRegistration = {
  displayName: string;
  phoneE164: string;
  pin: string;
};

export type RegistrationFieldErrors = {
  displayName?: string;
  phone?: string;
  pin?: string;
};

export const REGISTRATION_FIELD_MESSAGES = {
  displayName: "Indiquez votre nom.",
  displayNameTooLong: "Le nom est trop long.",
  phone: "Indiquez un numéro de téléphone camerounais valide.",
  pin: "Le PIN doit contenir exactement 6 chiffres.",
} as const;

export function coachRegistrationFieldErrors(input: {
  displayName?: unknown;
  phone?: unknown;
  pin?: unknown;
}): RegistrationFieldErrors {
  const errors: RegistrationFieldErrors = {};
  const displayName = typeof input.displayName === "string" ? input.displayName.trim() : "";
  const phone = typeof input.phone === "string" ? normalizePhone(input.phone) : null;
  const pin = typeof input.pin === "string" ? input.pin : "";

  if (!displayName) {
    errors.displayName = REGISTRATION_FIELD_MESSAGES.displayName;
  } else if (displayName.length > MAX_DISPLAY_NAME_LENGTH) {
    errors.displayName = REGISTRATION_FIELD_MESSAGES.displayNameTooLong;
  }

  if (!phone) {
    errors.phone = REGISTRATION_FIELD_MESSAGES.phone;
  }

  if (!isValidPin(pin)) {
    errors.pin = REGISTRATION_FIELD_MESSAGES.pin;
  }

  return errors;
}

export function validateCoachRegistration(input: {
  displayName?: unknown;
  phone?: unknown;
  pin?: unknown;
}): CoachRegistration | null {
  const errors = coachRegistrationFieldErrors(input);
  if (errors.displayName || errors.phone || errors.pin) {
    return null;
  }

  return {
    displayName: (input.displayName as string).trim(),
    phoneE164: normalizePhone(input.phone as string) as string,
    pin: input.pin as string,
  };
}

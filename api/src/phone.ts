const CAMEROON_MOBILE = /^6\d{8}$/;

export function normalizePhone(input: string, defaultCountry = "CM"): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const digits = trimmed.replace(/[^\d+]/g, "");
  let national = digits;

  if (national.startsWith("+")) {
    national = national.slice(1);
  }

  if (national.startsWith("00")) {
    national = national.slice(2);
  }

  if (defaultCountry === "CM") {
    if (national.startsWith("237") && national.length === 12) {
      national = national.slice(3);
    }
    if (CAMEROON_MOBILE.test(national)) {
      return `+237${national}`;
    }
  }

  return null;
}

export type RegistrationFieldErrors = {
  displayName?: string;
  phone?: string;
  pin?: string;
};

const CAMEROON_MOBILE = /^(?:\+237|237)?6\d{8}$/;

export function validateCoachRegistrationFields(input: {
  displayName: string;
  phone: string;
  pin: string;
}): RegistrationFieldErrors {
  const errors: RegistrationFieldErrors = {};
  const displayName = input.displayName.trim();
  const phone = input.phone.trim().replace(/[\s-]/g, "");

  if (!displayName) {
    errors.displayName = "Indiquez votre nom.";
  } else if (displayName.length > 80) {
    errors.displayName = "Le nom est trop long.";
  }

  if (!CAMEROON_MOBILE.test(phone)) {
    errors.phone = "Indiquez un numéro de téléphone camerounais valide.";
  }

  if (!/^\d{6}$/.test(input.pin)) {
    errors.pin = "Le PIN doit contenir exactement 6 chiffres.";
  }

  return errors;
}

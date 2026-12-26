export type HabitFieldErrors = {
  domain?: string;
  name?: string;
  type?: string;
  targetValue?: string;
  unit?: string;
  targetTime?: string;
  repeatMode?: string;
  weekdays?: string;
  toleranceMinutes?: string;
};

export type HabitDraft = {
  domain: string;
  name: string;
  type: string;
  targetValue: string;
  unit: string;
  targetTime: string;
  repeatMode: string;
  weekdays: number[];
};

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;

export function validateHabitFields(input: HabitDraft): HabitFieldErrors {
  const errors: HabitFieldErrors = {};
  const domain = input.domain.trim();
  const name = input.name.trim();

  if (!domain) {
    errors.domain = "Indiquez un domaine.";
  } else if (domain.length > 40) {
    errors.domain = "Le domaine est trop long.";
  }

  if (!name) {
    errors.name = "Indiquez un nom.";
  } else if (name.length > 80) {
    errors.name = "Le nom est trop long.";
  }

  if (input.type !== "quantity" && input.type !== "time" && input.type !== "boolean") {
    errors.type = "Choisissez comment mesurer.";
    return errors;
  }

  if (input.type === "quantity") {
    const value = Number(input.targetValue.trim().replace(",", "."));
    if (!Number.isFinite(value) || value <= 0) {
      errors.targetValue = "L'objectif doit être un nombre supérieur à zéro.";
    }
    const unit = input.unit.trim();
    if (!unit) {
      errors.unit = "Indiquez une unité.";
    } else if (unit.length > 20) {
      errors.unit = "L'unité est trop longue.";
    }
  }

  if (input.type === "time" && !TIME_PATTERN.test(input.targetTime)) {
    errors.targetTime = "Indiquez une heure au format HH:MM.";
  }

  if (input.repeatMode !== "daily" && input.repeatMode !== "weekdays") {
    errors.repeatMode = "Choisissez tous les jours ou certains jours.";
  } else if (input.repeatMode === "weekdays" && input.weekdays.length === 0) {
    errors.weekdays = "Choisissez au moins un jour.";
  }

  return errors;
}

export const HABIT_TYPES = ["quantity", "time", "boolean"] as const;
export type HabitType = (typeof HABIT_TYPES)[number];

export const REPEAT_MODES = ["daily", "weekdays"] as const;
export type RepeatMode = (typeof REPEAT_MODES)[number];
export const ALL_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

export const MAX_HABIT_NAME_LENGTH = 80;
export const MAX_HABIT_DOMAIN_LENGTH = 40;
export const MAX_HABIT_UNIT_LENGTH = 20;
export const DEFAULT_TIME_TOLERANCE_MINUTES = 30;

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/;

export type HabitInput = {
  domain?: unknown;
  name?: unknown;
  type?: unknown;
  targetValue?: unknown;
  unit?: unknown;
  targetTime?: unknown;
  repeatMode?: unknown;
  weekdays?: unknown;
};

export type HabitFieldErrors = {
  domain?: string;
  name?: string;
  type?: string;
  targetValue?: string;
  unit?: string;
  targetTime?: string;
  repeatMode?: string;
  weekdays?: string;
};

export type ValidHabit = {
  domain: string;
  name: string;
  type: HabitType;
  targetValue: number | null;
  unit: string | null;
  targetTime: string | null;
  toleranceMinutes: number | null;
  repeatMode: RepeatMode;
  weekdays: number[];
};

export const HABIT_FIELD_MESSAGES = {
  domain: "Indiquez un domaine.",
  domainTooLong: "Le domaine est trop long.",
  name: "Indiquez un nom.",
  nameTooLong: "Le nom est trop long.",
  type: "Choisissez un type d'habitude.",
  targetValue: "L'objectif doit être un nombre supérieur à zéro.",
  unit: "Indiquez une unité.",
  unitTooLong: "L'unité est trop longue.",
  targetTime: "Indiquez une heure au format HH:MM.",
  repeatMode: "Choisissez tous les jours ou certains jours.",
  weekdays: "Choisissez au moins un jour.",
  toleranceMinutes: "La tolérance doit être un nombre entier de minutes, zéro ou plus.",
} as const;

export type HabitStatus = "pending" | "active" | "rejected" | "archived";

export type HabitAdjustmentInput = {
  targetValue?: unknown;
  unit?: unknown;
  targetTime?: unknown;
  toleranceMinutes?: unknown;
};

export type HabitAdjustmentErrors = {
  targetValue?: string;
  unit?: string;
  targetTime?: string;
  toleranceMinutes?: string;
};

export type CurrentHabitValues = {
  type: HabitType;
  targetValue: number | null;
  unit: string | null;
  targetTime: string | null;
  toleranceMinutes: number | null;
};

export type AdjustedHabit = {
  targetValue: number | null;
  unit: string | null;
  targetTime: string | null;
  toleranceMinutes: number | null;
};

export function isHabitType(value: unknown): value is HabitType {
  return typeof value === "string" && (HABIT_TYPES as readonly string[]).includes(value);
}

export function isRepeatMode(value: unknown): value is RepeatMode {
  return typeof value === "string" && (REPEAT_MODES as readonly string[]).includes(value);
}

export function normalizeWeekdays(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const days = [...new Set(value.map((item) => Number(item)))].sort((a, b) => a - b);
  if (days.some((day) => !Number.isInteger(day) || day < 1 || day > 7)) {
    return null;
  }
  return days;
}

export function normalizeTargetTime(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = value.trim().match(TIME_PATTERN);
  if (!match) return null;
  return `${match[1]}:${match[2]}`;
}

export function isValidTargetTime(value: unknown): value is string {
  return normalizeTargetTime(value) !== null;
}

export function parsePositiveNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0 ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.trim().replace(",", "."));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

export function habitFieldErrors(input: HabitInput): HabitFieldErrors {
  const errors: HabitFieldErrors = {};
  const domain = typeof input.domain === "string" ? input.domain.trim() : "";
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const type = input.type;

  if (!domain) {
    errors.domain = HABIT_FIELD_MESSAGES.domain;
  } else if (domain.length > MAX_HABIT_DOMAIN_LENGTH) {
    errors.domain = HABIT_FIELD_MESSAGES.domainTooLong;
  }

  if (!name) {
    errors.name = HABIT_FIELD_MESSAGES.name;
  } else if (name.length > MAX_HABIT_NAME_LENGTH) {
    errors.name = HABIT_FIELD_MESSAGES.nameTooLong;
  }

  if (!isHabitType(type)) {
    errors.type = HABIT_FIELD_MESSAGES.type;
    return errors;
  }

  if (type === "quantity") {
    if (parsePositiveNumber(input.targetValue) === null) {
      errors.targetValue = HABIT_FIELD_MESSAGES.targetValue;
    }
    const unit = typeof input.unit === "string" ? input.unit.trim() : "";
    if (!unit) {
      errors.unit = HABIT_FIELD_MESSAGES.unit;
    } else if (unit.length > MAX_HABIT_UNIT_LENGTH) {
      errors.unit = HABIT_FIELD_MESSAGES.unitTooLong;
    }
  }

  if (type === "time" && !normalizeTargetTime(input.targetTime)) {
    errors.targetTime = HABIT_FIELD_MESSAGES.targetTime;
  }

  const repeatMode = input.repeatMode === undefined || input.repeatMode === null || input.repeatMode === ""
    ? "daily"
    : input.repeatMode;
  if (!isRepeatMode(repeatMode)) {
    errors.repeatMode = HABIT_FIELD_MESSAGES.repeatMode;
  } else if (repeatMode === "weekdays" && !normalizeWeekdays(input.weekdays)) {
    errors.weekdays = HABIT_FIELD_MESSAGES.weekdays;
  }

  return errors;
}

export function validateHabit(input: HabitInput): ValidHabit | null {
  const errors = habitFieldErrors(input);
  if (Object.keys(errors).length > 0) {
    return null;
  }

  const type = input.type as HabitType;
  const repeatMode: RepeatMode =
    input.repeatMode === undefined || input.repeatMode === null || input.repeatMode === ""
      ? "daily"
      : (input.repeatMode as RepeatMode);
  return {
    domain: (input.domain as string).trim(),
    name: (input.name as string).trim(),
    type,
    targetValue: type === "quantity" ? parsePositiveNumber(input.targetValue) : null,
    unit: type === "quantity" ? (input.unit as string).trim() : null,
    targetTime: type === "time" ? normalizeTargetTime(input.targetTime) : null,
    toleranceMinutes: type === "time" ? DEFAULT_TIME_TOLERANCE_MINUTES : null,
    repeatMode,
    weekdays: repeatMode === "weekdays" ? (normalizeWeekdays(input.weekdays) as number[]) : ALL_WEEKDAYS,
  };
}

export function isChecklistHabit(status: unknown): boolean {
  return status === "active";
}

export function habitsForChecklist<T extends { status: string }>(habits: T[]): T[] {
  return habits.filter((habit) => isChecklistHabit(habit.status));
}

export function parseToleranceMinutes(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isInteger(value) && value >= 0 ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.trim());
    return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
  }
  return null;
}

export function resolveTimeTolerance(value: unknown): number | null {
  if (value === undefined || value === null || value === "") {
    return DEFAULT_TIME_TOLERANCE_MINUTES;
  }
  return parseToleranceMinutes(value);
}

function isOmitted(value: unknown): boolean {
  return value === undefined || value === null || value === "";
}

export function habitAdjustmentFieldErrors(
  current: CurrentHabitValues,
  input: HabitAdjustmentInput,
): HabitAdjustmentErrors {
  const errors: HabitAdjustmentErrors = {};

  if (current.type === "quantity") {
    if (!isOmitted(input.targetValue) && parsePositiveNumber(input.targetValue) === null) {
      errors.targetValue = HABIT_FIELD_MESSAGES.targetValue;
    }
    if (!isOmitted(input.unit)) {
      const unit = typeof input.unit === "string" ? input.unit.trim() : "";
      if (!unit) {
        errors.unit = HABIT_FIELD_MESSAGES.unit;
      } else if (unit.length > MAX_HABIT_UNIT_LENGTH) {
        errors.unit = HABIT_FIELD_MESSAGES.unitTooLong;
      }
    }
  }

  if (current.type === "time") {
    if (!isOmitted(input.targetTime) && !normalizeTargetTime(input.targetTime)) {
      errors.targetTime = HABIT_FIELD_MESSAGES.targetTime;
    }
    if (!isOmitted(input.toleranceMinutes) && parseToleranceMinutes(input.toleranceMinutes) === null) {
      errors.toleranceMinutes = HABIT_FIELD_MESSAGES.toleranceMinutes;
    }
  }

  return errors;
}

export function applyHabitAdjustment(
  current: CurrentHabitValues,
  input: HabitAdjustmentInput,
): AdjustedHabit | null {
  const errors = habitAdjustmentFieldErrors(current, input);
  if (Object.keys(errors).length > 0) {
    return null;
  }

  if (current.type === "quantity") {
    return {
      targetValue: isOmitted(input.targetValue)
        ? current.targetValue
        : parsePositiveNumber(input.targetValue),
      unit: isOmitted(input.unit) ? current.unit : (input.unit as string).trim(),
      targetTime: null,
      toleranceMinutes: null,
    };
  }

  if (current.type === "time") {
    return {
      targetValue: null,
      unit: null,
      targetTime: isOmitted(input.targetTime)
        ? current.targetTime
        : normalizeTargetTime(input.targetTime),
      toleranceMinutes: isOmitted(input.toleranceMinutes)
        ? (current.toleranceMinutes ?? DEFAULT_TIME_TOLERANCE_MINUTES)
        : parseToleranceMinutes(input.toleranceMinutes),
    };
  }

  return {
    targetValue: null,
    unit: null,
    targetTime: null,
    toleranceMinutes: null,
  };
}

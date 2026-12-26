import { DEFAULT_TIME_TOLERANCE_MINUTES, normalizeTargetTime, type HabitType } from "./habit.js";

export type EntryColor = "green" | "orange" | "red";

export type ScoredEntry = {
  color: EntryColor;
  points: number;
};

export type EntryInput = {
  quantityValue?: unknown;
  timeValue?: unknown;
  booleanValue?: unknown;
  color?: unknown;
  points?: unknown;
};

export type EntryFieldErrors = {
  quantityValue?: string;
  timeValue?: string;
  booleanValue?: string;
};

export type ValidEntry = {
  quantityValue: number | null;
  timeValue: string | null;
  booleanValue: boolean | null;
};

export const ENTRY_FIELD_MESSAGES = {
  quantityValue: "Indiquez une quantité, zéro ou plus.",
  timeValue: "Indiquez une heure au format HH:MM.",
  booleanValue: "Choisissez oui ou non.",
} as const;

export function parseQuantityEntry(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.trim().replace(",", "."));
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  }
  return null;
}

export function parseBooleanEntry(value: unknown): boolean | null {
  if (value === true || value === false) return value;
  return null;
}

function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function scoreQuantity(done: number, target: number): ScoredEntry {
  const points = Math.min(1, done / target);
  if (done >= target) return { color: "green", points: 1 };
  if (done > 0) return { color: "orange", points };
  return { color: "red", points: 0 };
}

export function scoreTime(actual: string, target: string, toleranceMinutes: number): ScoredEntry {
  let delta = timeToMinutes(actual) - timeToMinutes(target);
  if (delta < -12 * 60) delta += 24 * 60;
  if (delta <= 0) return { color: "green", points: 1 };
  if (delta <= toleranceMinutes) return { color: "orange", points: 0.5 };
  return { color: "red", points: 0 };
}

export function scoreBoolean(value: boolean): ScoredEntry {
  return value ? { color: "green", points: 1 } : { color: "red", points: 0 };
}

export function entryFieldErrors(type: HabitType, input: EntryInput): EntryFieldErrors {
  const errors: EntryFieldErrors = {};
  if (type === "quantity" && parseQuantityEntry(input.quantityValue) === null) {
    errors.quantityValue = ENTRY_FIELD_MESSAGES.quantityValue;
  }
  if (type === "time" && !normalizeTargetTime(input.timeValue)) {
    errors.timeValue = ENTRY_FIELD_MESSAGES.timeValue;
  }
  if (type === "boolean" && parseBooleanEntry(input.booleanValue) === null) {
    errors.booleanValue = ENTRY_FIELD_MESSAGES.booleanValue;
  }
  return errors;
}

export function validateEntry(type: HabitType, input: EntryInput): ValidEntry | null {
  const errors = entryFieldErrors(type, input);
  if (Object.keys(errors).length > 0) return null;
  return {
    quantityValue: type === "quantity" ? parseQuantityEntry(input.quantityValue) : null,
    timeValue: type === "time" ? normalizeTargetTime(input.timeValue) : null,
    booleanValue: type === "boolean" ? parseBooleanEntry(input.booleanValue) : null,
  };
}

export function scoreEntry(
  habit: {
    type: HabitType;
    targetValue: number | null;
    targetTime: string | null;
    toleranceMinutes: number | null;
  },
  entry: ValidEntry,
): ScoredEntry {
  if (habit.type === "quantity") {
    return scoreQuantity(entry.quantityValue ?? 0, habit.targetValue ?? 1);
  }
  if (habit.type === "time") {
    return scoreTime(
      entry.timeValue ?? "00:00",
      habit.targetTime ?? "00:00",
      habit.toleranceMinutes ?? DEFAULT_TIME_TOLERANCE_MINUTES,
    );
  }
  return scoreBoolean(entry.booleanValue === true);
}

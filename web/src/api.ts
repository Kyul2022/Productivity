export type Me = {
  id: string;
  displayName: string;
  role: "coach" | "member";
  status: string;
  group: { id: string };
};

export type FieldErrors = {
  displayName?: string;
  phone?: string;
  pin?: string;
};

export class ApiError extends Error {
  fields: FieldErrors;

  constructor(message: string, fields: FieldErrors = {}) {
    super(message);
    this.fields = fields;
  }
}

async function parseError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as { message?: string; fields?: FieldErrors };
    return new ApiError(body.message ?? "Une erreur est survenue.", body.fields ?? {});
  } catch {
    return new ApiError("Une erreur est survenue.");
  }
}

export async function fetchMe(): Promise<Me | null> {
  const response = await fetch("/api/auth/me", { credentials: "include" });
  if (response.status === 401) return null;
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as Me;
}

export async function registerCoach(displayName: string, phone: string, pin: string): Promise<Me> {
  const response = await fetch("/api/auth/register", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ displayName, phone, pin }),
  });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as Me;
}

export async function login(phone: string, pin: string): Promise<Me> {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, pin }),
  });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as Me;
}

export async function logout(): Promise<void> {
  const response = await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "include",
  });
  if (!response.ok && response.status !== 401) {
    throw await parseError(response);
  }
}

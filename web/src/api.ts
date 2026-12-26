export type Me = {
  id: string;
  displayName: string;
  role: "coach" | "member";
  status: string;
  group: { id: string };
  mentorName?: string | null;
};

export type FieldErrors = {
  displayName?: string;
  phone?: string;
  pin?: string;
  domain?: string;
  name?: string;
  type?: string;
  targetValue?: string;
  unit?: string;
  targetTime?: string;
  repeatMode?: string;
  weekdays?: string;
  toleranceMinutes?: string;
  quantityValue?: string;
  timeValue?: string;
  booleanValue?: string;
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
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  if (!response.ok && response.status !== 401) {
    throw await parseError(response);
  }
}

export type InvitationLink = {
  url: string;
  expiresAt: string;
};

export type InvitationInfo = {
  usable: true;
  purpose: "join" | "pin_reset";
};

export type GroupMember = {
  id: string;
  displayName: string;
  status: string;
  pendingHabitCount: number;
};

export async function createInvitation(): Promise<InvitationLink> {
  const response = await fetch("/api/invitations", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as InvitationLink;
}

export async function fetchInvitation(token: string): Promise<InvitationInfo> {
  const response = await fetch(`/api/invitations/${encodeURIComponent(token)}`, {
    credentials: "include",
  });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as InvitationInfo;
}

export async function acceptJoinInvitation(
  token: string,
  displayName: string,
  phone: string,
  pin: string,
): Promise<Me> {
  const response = await fetch(`/api/invitations/${encodeURIComponent(token)}/accept`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ displayName, phone, pin }),
  });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as Me;
}

export async function acceptPinReset(token: string, pin: string): Promise<void> {
  const response = await fetch(`/api/invitations/${encodeURIComponent(token)}/accept`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin }),
  });
  if (!response.ok) throw await parseError(response);
}

export async function fetchMembers(): Promise<GroupMember[]> {
  const response = await fetch("/api/members", { credentials: "include" });
  if (!response.ok) throw await parseError(response);
  const body = (await response.json()) as { members: GroupMember[] };
  return body.members;
}

export async function createPinReset(memberId: string): Promise<InvitationLink> {
  const response = await fetch(`/api/members/${encodeURIComponent(memberId)}/pin-reset`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as InvitationLink;
}

export type Habit = {
  id: string;
  domain: string;
  name: string;
  type: "quantity" | "time" | "boolean";
  targetValue: number | null;
  unit: string | null;
  targetTime: string | null;
  toleranceMinutes: number | null;
  repeatMode: "daily" | "weekdays";
  weekdays: number[];
  status: "pending" | "active" | "rejected" | "archived";
};

export type HabitAdjustmentPayload = {
  targetValue?: number;
  unit?: string;
  targetTime?: string;
  toleranceMinutes?: number;
};

export type HabitPayload = {
  domain: string;
  name: string;
  type: string;
  targetValue?: number;
  unit?: string;
  targetTime?: string;
  repeatMode: "daily" | "weekdays";
  weekdays?: number[];
};

export async function fetchHabits(): Promise<Habit[]> {
  const response = await fetch("/api/habits", { credentials: "include" });
  if (!response.ok) throw await parseError(response);
  const body = (await response.json()) as { habits: Habit[] };
  return body.habits;
}

export async function createHabit(payload: HabitPayload): Promise<Habit> {
  const response = await fetch("/api/habits", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as Habit;
}

export async function fetchMemberHabits(memberId: string): Promise<Habit[]> {
  const response = await fetch(`/api/members/${encodeURIComponent(memberId)}/habits`, {
    credentials: "include",
  });
  if (!response.ok) throw await parseError(response);
  const body = (await response.json()) as { habits: Habit[] };
  return body.habits;
}

export async function validateHabit(habitId: string, payload: HabitAdjustmentPayload = {}): Promise<Habit> {
  const response = await fetch(`/api/habits/${encodeURIComponent(habitId)}/validate`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as Habit;
}

export async function deleteHabit(habitId: string): Promise<void> {
  const response = await fetch(`/api/habits/${encodeURIComponent(habitId)}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!response.ok) throw await parseError(response);
}

export type TodayEntry = {
  quantityValue: number | null;
  timeValue: string | null;
  booleanValue: boolean | null;
  color: "green" | "orange" | "red";
  points: number;
};

export type TodayHabit = {
  id: string;
  domain: string;
  name: string;
  type: "quantity" | "time" | "boolean";
  targetValue: number | null;
  unit: string | null;
  targetTime: string | null;
  toleranceMinutes: number | null;
  entry: TodayEntry | null;
};

export type TodayReport = {
  reportDate: string;
  status: "draft" | "submitted" | "caught_up";
  submittedAt: string | null;
  punctuality: "on_time" | "late" | "missed" | null;
  score: number | null;
  habits: TodayHabit[];
};

export type ScoreSummary = {
  reportDate: string;
  status: "draft" | "submitted" | "caught_up";
  score: number | null;
  streak: number;
};

export type MemberReport = TodayReport & {
  member?: { id: string; displayName: string };
};

export async function fetchTodayReport(): Promise<TodayReport> {
  const response = await fetch("/api/reports/today", { credentials: "include" });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as TodayReport;
}

export async function saveTodayEntry(
  habitId: string,
  payload: { quantityValue?: number; timeValue?: string; booleanValue?: boolean },
): Promise<TodayEntry> {
  const response = await fetch(`/api/reports/today/entries/${encodeURIComponent(habitId)}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as TodayEntry;
}

export async function submitTodayReport(): Promise<TodayReport> {
  const response = await fetch("/api/reports/today/submit", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as TodayReport;
}

export async function fetchMyScore(): Promise<ScoreSummary> {
  const response = await fetch("/api/me/score", { credentials: "include" });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as ScoreSummary;
}

export async function fetchMemberScore(memberId: string): Promise<ScoreSummary> {
  const response = await fetch(`/api/members/${encodeURIComponent(memberId)}/score`, {
    credentials: "include",
  });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as ScoreSummary;
}

export async function fetchMemberReport(memberId: string, date = "today"): Promise<MemberReport> {
  const response = await fetch(
    `/api/members/${encodeURIComponent(memberId)}/reports/${encodeURIComponent(date)}`,
    {
      credentials: "include",
    },
  );
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as MemberReport;
}

export type TrackerBadge = {
  date: string;
  punctuality: "on_time" | "late" | "missed" | null;
};

export type TrackerMember = {
  id: string;
  displayName: string;
  joinedOn: string;
  badges: TrackerBadge[];
};

export type TrackerWeek = {
  today: string;
  weekStart: string;
  weekEnd: string;
  previousWeek: string | null;
  nextWeek: string | null;
  firstWeek: string;
  currentWeek: string;
  days: string[];
  members: TrackerMember[];
};

export async function fetchTracker(week?: string): Promise<TrackerWeek> {
  const query = week ? `?week=${encodeURIComponent(week)}` : "";
  const response = await fetch(`/api/tracker${query}`, { credentials: "include" });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as TrackerWeek;
}

export async function rejectHabit(habitId: string): Promise<Habit> {
  const response = await fetch(`/api/habits/${encodeURIComponent(habitId)}/reject`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as Habit;
}

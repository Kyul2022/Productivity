export const MAX_LOGIN_FAILURES = 5;
export const LOGIN_PAUSE_MINUTES = 15;

export function isLoginPaused(recentFailures: number): boolean {
  return recentFailures >= MAX_LOGIN_FAILURES;
}

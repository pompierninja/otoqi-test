/** Trimmed and lowercased, so the login and its throttle see one account however it is typed. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

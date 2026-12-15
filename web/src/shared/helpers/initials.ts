const WHITESPACE = /\s+/;

/** An avatar's letters, of the first word and the last: "Pierre Martin" is PM, "admin" is A. */
export function initials(name: string): string {
  const [first, ...rest] = name.trim().split(WHITESPACE);
  const last = rest.at(-1) ?? '';
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

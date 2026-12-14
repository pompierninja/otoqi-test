const FORBIDDEN = 'Forbidden';
const ROLES_SEPARATOR = ' or ';

function forbidden(allowedRoles: readonly string[]): string {
  if (allowedRoles.length === 0) {
    return FORBIDDEN;
  }
  return `${FORBIDDEN} — ${allowedRoles.join(ROLES_SEPARATOR)} role required`;
}

export const ERROR_MESSAGES = {
  invalidCredentials: 'Invalid credentials',
  unauthorized: 'Unauthorized',
  forbidden,
  transportNotFound: 'Transport not found',
  invalidCursor: 'Invalid cursor',
  tooManyRequests: 'Too many requests',
  internal: 'Internal server error',
} as const;

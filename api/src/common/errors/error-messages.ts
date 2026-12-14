export const ERROR_MESSAGES = {
  invalidCredentials: 'Invalid credentials',
  unauthorized: 'Unauthorized',
  forbidden: (roles: readonly string[]) =>
    roles.length === 0 ? 'Forbidden' : `Forbidden — ${roles.join(' or ')} role required`,
  transportNotFound: 'Transport not found',
  tooManyRequests: 'Too many requests',
  internal: 'Internal server error',
} as const;

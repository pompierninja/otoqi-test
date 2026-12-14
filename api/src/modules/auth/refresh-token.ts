import { isUUID } from 'class-validator';
import { REFRESH_TOKEN_SEPARATOR } from './auth.constants.js';
import type { RefreshToken } from './types/refresh-token.js';

export function formatRefreshToken({ sessionId, secret }: RefreshToken): string {
  return [sessionId, secret].join(REFRESH_TOKEN_SEPARATOR);
}

// Exactly `<uuid>.<secret>`; the id is checked before any query, as Postgres errors on a bad UUID.
export function parseRefreshToken(value: string | undefined): RefreshToken | null {
  const [sessionId, secret, ...rest] = value?.split(REFRESH_TOKEN_SEPARATOR) ?? [];
  if (rest.length > 0 || !isUUID(sessionId) || !secret) {
    return null;
  }
  return { sessionId, secret };
}

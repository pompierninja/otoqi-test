import type { ThrottlerOptions } from '@nestjs/throttler';
import { argon2id, type HashOptions } from 'argon2';
import type { CookieOptions } from 'express';
import { API_PREFIX, API_VERSION } from '../../app.setup.js';

export const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;

export const AUTH_ROUTE = 'auth';

export enum AuthPath {
  Login = 'login',
  Refresh = 'refresh',
  Logout = 'logout',
}

// OWASP's minimum for argon2id: 19 MiB of memory (counted in KiB), 2 passes, 1 lane.
export const ARGON2_OPTIONS = {
  type: argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} satisfies HashOptions;
export const PASSWORD_MAX_LENGTH = 256;

export const LOGIN_THROTTLE = {
  name: 'login',
  ttl: MINUTE_MS,
  limit: 10,
} satisfies ThrottlerOptions;

// RFC 8725: the one algorithm the API signs with and accepts.
export const JWT_ALGORITHM = 'HS256';
export const ACCESS_TOKEN_TTL_SECONDS = HOUR_MS / SECOND_MS;

export const SESSION_TTL_MS = 12 * HOUR_MS;
export const REFRESH_SECRET_BYTES = 32;
// The refresh token is `<session id>.<secret>`; base64url never contains the separator.
export const REFRESH_TOKEN_SEPARATOR = '.';
export const REFRESH_SECRET_ENCODING = 'base64url';

export const REFRESH_COOKIE = {
  name: '__Secure-refresh_token',
  options: {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    // The auth routes alone receive it, never the other API calls.
    path: `/${API_PREFIX}/v${API_VERSION}/${AUTH_ROUTE}`,
  },
} satisfies { name: string; options: CookieOptions };

import type { ThrottlerOptions } from '@nestjs/throttler';
import { argon2id, type HashOptions } from 'argon2';
import type { CookieOptions } from 'express';
import { API_ROOT } from '../../app.constants.js';
import { HOUR_MS, MINUTE_MS, SECOND_MS } from '../../common/constants/time.constants.js';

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

// The only throttler, so it keeps the default name, which gives the headers no suffix.
export const LOGIN_THROTTLE = {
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
    path: `${API_ROOT}/${AUTH_ROUTE}`,
  },
} satisfies { name: string; options: CookieOptions };

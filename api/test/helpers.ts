import { randomUUID } from 'node:crypto';
import { HttpStatus } from '@nestjs/common';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { hash } from 'argon2';
import request, { type Response, type Test } from 'supertest';
import { onTestFinished } from 'vitest';
import { API_ROOT } from '../src/app.constants.js';
import { DEMO_USERS } from '../src/database/demo-users.js';
import { PrismaService } from '../src/database/prisma.service.js';
import type { Role } from '../src/generated/prisma/enums.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  ARGON2_OPTIONS,
  AUTH_ROUTE,
  AuthPath,
  JWT_ALGORITHM,
  REFRESH_COOKIE,
  REFRESH_TOKEN_SEPARATOR,
} from '../src/modules/auth/auth.constants.js';
import type { TokenResponse } from '../src/modules/auth/dto/token.response.js';
import type { AccessTokenClaims } from '../src/modules/auth/types/access-token-claims.js';
import type { RefreshToken } from '../src/modules/auth/types/refresh-token.js';
import type { Credentials } from './types/credentials.js';
import type { NewUser } from './types/new-user.js';
import type { SetCookie } from './types/set-cookie.js';
import type { SignedIn } from './types/signed-in.js';

const FORWARDED_FOR = 'X-Forwarded-For';
const AUTHORIZATION = 'Authorization';
const BEARER_SCHEME = 'Bearer';
const COOKIE_ATTRIBUTE_SEPARATOR = '; ';
const jwt = new JwtService();

export const authPath = (path: AuthPath) => `${API_ROOT}/${AUTH_ROUTE}/${path}`;

let clients = 0;

// Documentation addresses (RFC 3849), one /64 each: the throttler counts an IPv6 client per /64.
export function nextClientAddress(): string {
  clients += 1;
  return `2001:db8:${clients.toString(16)}::1`;
}

// A new client address per login keeps the real throttle on without the suite ever reaching it.
export function postLogin(app: NestExpressApplication, clientAddress = nextClientAddress()): Test {
  return request(app.getHttpServer())
    .post(authPath(AuthPath.Login))
    .set(FORWARDED_FOR, clientAddress);
}

export async function loginWith(
  app: NestExpressApplication,
  credentials: Credentials,
): Promise<SignedIn> {
  const response = await postLogin(app).send(credentials).expect(HttpStatus.OK);
  return { token: tokenOf(response), cookie: refreshCookieSetBy(response).pair };
}

export function tokenOf(response: Response): string {
  return (response.body as TokenResponse).token;
}

export function loginAs(app: NestExpressApplication, role: Role): Promise<SignedIn> {
  return loginWith(app, demoCredentials(role));
}

// For a test that changes its user: the demo accounts stay as the other tests expect them.
export async function signInNewUser(app: NestExpressApplication, role: Role): Promise<NewUser> {
  const prisma = app.get(PrismaService);
  const credentials = { email: `${randomUUID()}@otoqi.test`, password: randomUUID() };
  const { id } = await prisma.user.create({
    data: {
      email: credentials.email,
      password_hash: await hash(credentials.password, ARGON2_OPTIONS),
      role,
    },
    select: { id: true },
  });
  onTestFinished(async () => {
    await prisma.user.delete({ where: { id } });
  });
  return { id, ...(await loginWith(app, credentials)) };
}

export function demoCredentials(role: Role): Credentials {
  const user = DEMO_USERS.find((demoUser) => demoUser.role === role);
  if (user === undefined) {
    throw new Error(`No demo user has the ${role} role`);
  }
  return { email: user.email, password: user.password };
}

export function refreshCookieSetBy(response: Response): SetCookie {
  const header = response
    .get('Set-Cookie')
    ?.find((cookie) => cookie.startsWith(`${REFRESH_COOKIE.name}=`));
  if (header === undefined) {
    throw new Error('The response sets no refresh cookie');
  }
  const [pair, ...attributes] = header.split(COOKIE_ATTRIBUTE_SEPARATOR);
  return { pair, attributes };
}

export function refreshTokenOf(cookie: string): RefreshToken {
  const [sessionId, secret] = cookie
    .slice(`${REFRESH_COOKIE.name}=`.length)
    .split(REFRESH_TOKEN_SEPARATOR);
  return { sessionId, secret };
}

export function authorization(token: string, scheme = BEARER_SCHEME): Record<string, string> {
  return { [AUTHORIZATION]: `${scheme} ${token}` };
}

// Signs as the app does; an option changes one thing, for the expired and forged cases.
export function signTestToken(payload: object, options: JwtSignOptions = {}): string {
  return jwt.sign(payload, {
    secret: appSigningKey(),
    algorithm: JWT_ALGORITHM,
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    ...options,
  });
}

export function claimsOf(token: string): AccessTokenClaims {
  const { user_id, role, sid } = jwt.decode<AccessTokenClaims>(token);
  return { user_id, role, sid };
}

function appSigningKey(): Buffer {
  const { JWT_SECRET } = process.env;
  if (JWT_SECRET === undefined) {
    throw new Error('JWT_SECRET is not set');
  }
  return Buffer.from(JWT_SECRET, 'base64');
}

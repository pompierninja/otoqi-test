import { HttpStatus } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Test } from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { API_ROOT } from '../src/app.constants.js';
import { SECOND_MS } from '../src/common/constants/time.constants.js';
import { ERROR_MESSAGES } from '../src/common/errors/error-messages.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { DEMO_USERS } from '../src/database/demo-users.js';
import { Role } from '../src/generated/prisma/enums.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  AUTH_ROUTE,
  JWT_ALGORITHM,
  LOGIN_THROTTLE,
  PASSWORD_MAX_LENGTH,
  REFRESH_SECRET_BYTES,
  REFRESH_SECRET_ENCODING,
  SESSION_TTL_MS,
} from '../src/modules/auth/auth.constants.js';
import { permissionsOf } from '../src/modules/authorization/role-permissions.js';
import { createTestApp } from './app.factory.js';
import {
  demoCredentials,
  nextClientAddress,
  postLogin,
  refreshCookieSetBy,
  refreshTokenOf,
  tokenOf,
} from './helpers.js';

const ANY_STRING: unknown = expect.any(String);
const ANY_NUMBER: unknown = expect.any(Number);
const ADMIN = demoCredentials(Role.admin);
const VIEWER = demoCredentials(Role.viewer);
const THROTTLED = { email: 'throttled@otoqi.test', password: 'not-a-password' };
// RFC 9110 §10.2.3: the seconds to wait before trying again.
const RETRY_AFTER_HEADER = 'Retry-After';

describe('login', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const jwt = new JwtService();

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(DEMO_USERS)(
    'logs the admin and the viewer in: $role',
    async ({ email, password, role }) => {
      const response = await postLogin(app).send({ email, password });

      expect(response.status).toBe(HttpStatus.OK);
      expect(response.body).toStrictEqual({
        token: ANY_STRING,
        role,
        expires_in: ACCESS_TOKEN_TTL_SECONDS,
        permissions: permissionsOf(role),
      });
      const { pair, attributes } = refreshCookieSetBy(response);
      const { secret } = refreshTokenOf(pair);
      expect(Buffer.from(secret, REFRESH_SECRET_ENCODING)).toHaveLength(REFRESH_SECRET_BYTES);
      const expectedAttributes = [
        `Max-Age=${SESSION_TTL_MS / SECOND_MS}`,
        expect.stringMatching(/^Expires=/),
        `Path=${API_ROOT}/${AUTH_ROUTE}`,
        'HttpOnly',
        'Secure',
        'SameSite=Strict',
      ];
      expect(attributes).toHaveLength(expectedAttributes.length);
      expect(attributes).toEqual(expect.arrayContaining(expectedAttributes));
    },
  );

  it('signs an HS256 token naming the user, the role and the session, valid one hour', async () => {
    const response = await postLogin(app).send(ADMIN);

    const { header, payload } = jwt.decode<{ iat: number; exp: number }>(tokenOf(response), {
      complete: true,
    });
    const { id } = await prisma.user.findUniqueOrThrow({
      where: { email: ADMIN.email },
      select: { id: true },
    });
    expect(header.alg).toBe(JWT_ALGORITHM);
    expect(payload).toStrictEqual({
      user_id: id,
      role: Role.admin,
      sid: refreshTokenOf(refreshCookieSetBy(response).pair).sessionId,
      iat: ANY_NUMBER,
      exp: ANY_NUMBER,
    });
    expect(payload.exp - payload.iat).toBe(ACCESS_TOKEN_TTL_SECONDS);
  });

  it('answers a wrong password and an unknown email with the same 401', async () => {
    const responses = await Promise.all([
      postLogin(app).send({ email: ADMIN.email, password: `${ADMIN.password}!` }),
      postLogin(app).send({ email: 'nobody@otoqi.com', password: ADMIN.password }),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
      expect(response.body).toEqual({ error: ERROR_MESSAGES.invalidCredentials });
      expect(response.get('Set-Cookie')).toBeUndefined();
    }
  });

  it('accepts a padded, mixed-case email', async () => {
    const response = await postLogin(app).send({
      email: `  ${ADMIN.email.toUpperCase()} `,
      password: ADMIN.password,
    });

    expect(response.status).toBe(HttpStatus.OK);
  });

  it.each<{ name: string; send: (login: Test) => Test }>([
    { name: 'malformed JSON', send: (login) => login.type('json').send('{bad') },
    { name: 'a form-encoded body', send: (login) => login.type('form').send(ADMIN) },
    { name: 'an email that is not one', send: (login) => login.send({ ...ADMIN, email: 'admin' }) },
    { name: 'a numeric email', send: (login) => login.send({ ...ADMIN, email: 42 }) },
    {
      name: 'an email in an array',
      send: (login) => login.send({ ...ADMIN, email: [ADMIN.email] }),
    },
    {
      name: 'an email in an object',
      send: (login) => login.send({ ...ADMIN, email: { value: ADMIN.email } }),
    },
    { name: 'an empty password', send: (login) => login.send({ ...ADMIN, password: '' }) },
    { name: 'a numeric password', send: (login) => login.send({ ...ADMIN, password: 42 }) },
    {
      name: 'a password in an array',
      send: (login) => login.send({ ...ADMIN, password: [ADMIN.password] }),
    },
    {
      name: 'a password in an object',
      send: (login) => login.send({ ...ADMIN, password: { value: ADMIN.password } }),
    },
    {
      name: 'a password over the length limit',
      send: (login) => login.send({ ...ADMIN, password: 'x'.repeat(PASSWORD_MAX_LENGTH + 1) }),
    },
    { name: 'an unknown field', send: (login) => login.send({ ...ADMIN, remember: true }) },
  ])('answers a malformed, non-JSON or non-string body with 400: $name', async ({ send }) => {
    const response = await send(postLogin(app));

    expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    expect(response.body).toEqual({ error: ANY_STRING });
  });

  describe('throttle', () => {
    const spendBudget = async (address: string, spellings: string[]) => {
      for (let count = 0; count < LOGIN_THROTTLE.limit; count += 1) {
        const email = spellings[count % spellings.length];
        const response = await postLogin(app, address).send({ ...THROTTLED, email });
        expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
      }
    };

    it('throttles the 11th attempt on one account from one address within a minute', async () => {
      const address = nextClientAddress();
      await spendBudget(address, [THROTTLED.email]);

      const response = await postLogin(app, address).send(THROTTLED);

      expect(response.status).toBe(HttpStatus.TOO_MANY_REQUESTS);
      expect(response.body).toEqual({ error: ERROR_MESSAGES.tooManyRequests });
      const retryAfter = Number(response.get(RETRY_AFTER_HEADER));
      expect(retryAfter).toBeGreaterThan(0);
      expect(retryAfter).toBeLessThanOrEqual(LOGIN_THROTTLE.ttl / SECOND_MS);
    });

    it('counts every spelling of an email against its one account', async () => {
      const address = nextClientAddress();
      await spendBudget(address, [THROTTLED.email.toUpperCase(), `  ${THROTTLED.email} `]);

      const response = await postLogin(app, address).send(THROTTLED);

      expect(response.status).toBe(HttpStatus.TOO_MANY_REQUESTS);
    });

    it('keeps the other accounts of that address open', async () => {
      const address = nextClientAddress();
      await spendBudget(address, [THROTTLED.email]);

      const wrongPassword = await postLogin(app, address).send({
        ...VIEWER,
        password: `${VIEWER.password}!`,
      });
      const rightPassword = await postLogin(app, address).send(VIEWER);

      expect(wrongPassword.status).toBe(HttpStatus.UNAUTHORIZED);
      expect(rightPassword.status).toBe(HttpStatus.OK);
    });
  });
});

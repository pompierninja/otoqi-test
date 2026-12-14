import { randomUUID } from 'node:crypto';
import { HttpStatus, Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { hash } from 'argon2';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, onTestFinished, vi } from 'vitest';
import { API_ROOT } from '../src/app.constants.js';
import { SECOND_MS } from '../src/common/constants/time.constants.js';
import { ERROR_MESSAGES } from '../src/common/errors/error-messages.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { Role } from '../src/generated/prisma/enums.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  ARGON2_OPTIONS,
  AUTH_ROUTE,
  AuthPath,
  REFRESH_COOKIE,
  REFRESH_TOKEN_SEPARATOR,
} from '../src/modules/auth/auth.constants.js';
import { permissionsOf } from '../src/modules/authorization/role-permissions.js';
import { ACCESS_ROUTE, AccessPath } from './access.constants.js';
import { AccessController } from './access.controller.js';
import { createTestApp } from './app.factory.js';
import {
  authorization,
  authPath,
  claimsOf,
  loginAs,
  loginWith,
  refreshCookieSetBy,
  refreshTokenOf,
  tokenOf,
} from './helpers.js';

const COOKIE = 'Cookie';
const ANY_STRING: unknown = expect.any(String);
const UNKNOWN_SESSION_ID = randomUUID();

const refreshCookie = (...parts: string[]) =>
  `${REFRESH_COOKIE.name}=${parts.join(REFRESH_TOKEN_SEPARATOR)}`;

describe('session', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const postAuth = (path: AuthPath) => request(app.getHttpServer()).post(authPath(path));
  const refresh = (cookie: string) => postAuth(AuthPath.Refresh).set(COOKIE, cookie);
  const logout = (cookie: string) => postAuth(AuthPath.Logout).set(COOKIE, cookie);
  const read = (token: string) =>
    request(app.getHttpServer())
      .get(`${API_ROOT}/${ACCESS_ROUTE}/${AccessPath.Readable}`)
      .set(authorization(token));

  beforeAll(async () => {
    app = await createTestApp({ controllers: [AccessController] });
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rotates the refresh cookie and returns a new token', async () => {
    const viewer = await loginAs(app, Role.viewer);

    const response = await refresh(viewer.cookie);

    expect(response.status).toBe(HttpStatus.OK);
    expect(response.body).toStrictEqual({
      token: ANY_STRING,
      role: Role.viewer,
      expires_in: ACCESS_TOKEN_TTL_SECONDS,
      permissions: permissionsOf(Role.viewer),
    });
    expect(refreshCookieSetBy(response).pair).not.toBe(viewer.cookie);
    expect(claimsOf(tokenOf(response)).sid).toBe(claimsOf(viewer.token).sid);
    expect((await read(tokenOf(response))).status).toBe(HttpStatus.OK);
  });

  it('revokes the session when an old secret comes back', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const viewer = await loginAs(app, Role.viewer);
    const rotation = await refresh(viewer.cookie);
    const rotatedCookie = refreshCookieSetBy(rotation).pair;

    const replay = await refresh(viewer.cookie);

    expect(replay.status).toBe(HttpStatus.UNAUTHORIZED);
    expect((await refresh(rotatedCookie)).status).toBe(HttpStatus.UNAUTHORIZED);
    expect((await read(tokenOf(rotation))).status).toBe(HttpStatus.UNAUTHORIZED);
    const { sid, user_id } = claimsOf(viewer.token);
    const logged = JSON.stringify(warn.mock.calls);
    expect(warn).toHaveBeenCalledOnce();
    expect(logged).toContain(sid);
    expect(logged).toContain(user_id);
    expect(logged).not.toContain(refreshTokenOf(viewer.cookie).secret);
    expect(logged).not.toContain(refreshTokenOf(rotatedCookie).secret);
  });

  it('lets exactly one of two simultaneous refreshes through', async () => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const viewer = await loginAs(app, Role.viewer);

    const responses = await Promise.all([refresh(viewer.cookie), refresh(viewer.cookie)]);

    const statuses = responses.map(({ status }) => status);
    expect(statuses).toHaveLength(2);
    expect(statuses).toEqual(expect.arrayContaining([HttpStatus.OK, HttpStatus.UNAUTHORIZED]));
    const [winner] = responses.filter(({ ok }) => ok);
    expect((await refresh(refreshCookieSetBy(winner).pair)).status).toBe(HttpStatus.UNAUTHORIZED);
  });

  it.each([
    { name: 'no separator', cookie: refreshCookie(UNKNOWN_SESSION_ID) },
    { name: 'two separators', cookie: refreshCookie(UNKNOWN_SESSION_ID, 'secret', 'extra') },
    { name: 'a session id that is not a UUID', cookie: refreshCookie('session-1', 'secret') },
    { name: 'an empty secret', cookie: refreshCookie(UNKNOWN_SESSION_ID, '') },
    { name: "cookie-parser's JSON form", cookie: `${REFRESH_COOKIE.name}=j:{}` },
  ])('answers a malformed cookie with 401: $name', async ({ cookie }) => {
    const response = await refresh(cookie);

    expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
    expect(response.body).toEqual({ error: ERROR_MESSAGES.unauthorized });
    expect(response.get('Set-Cookie')).toBeUndefined();
  });

  it('answers a refresh without a cookie with 401 and no Set-Cookie', async () => {
    const response = await postAuth(AuthPath.Refresh);

    expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
    expect(response.body).toEqual({ error: ERROR_MESSAGES.unauthorized });
    expect(response.get('Set-Cookie')).toBeUndefined();
  });

  it('ends the session on logout', async () => {
    const viewer = await loginAs(app, Role.viewer);

    const response = await logout(viewer.cookie);

    expect(response.status).toBe(HttpStatus.NO_CONTENT);
    const { pair, attributes } = refreshCookieSetBy(response);
    expect(pair).toBe(`${REFRESH_COOKIE.name}=`);
    expect(attributes).toEqual(
      expect.arrayContaining([
        `Path=${API_ROOT}/${AUTH_ROUTE}`,
        `Expires=${new Date(0).toUTCString()}`,
        'HttpOnly',
        'Secure',
        'SameSite=Strict',
      ]),
    );
    expect((await read(viewer.token)).status).toBe(HttpStatus.UNAUTHORIZED);
    expect((await refresh(viewer.cookie)).status).toBe(HttpStatus.UNAUTHORIZED);
  });

  it('answers a logout without a cookie with 204 and no Set-Cookie', async () => {
    const response = await postAuth(AuthPath.Logout);

    expect(response.status).toBe(HttpStatus.NO_CONTENT);
    expect(response.get('Set-Cookie')).toBeUndefined();
  });

  it("refuses a refresh past the session's end", async () => {
    const viewer = await loginAs(app, Role.viewer);
    await prisma.session.update({
      where: { id: claimsOf(viewer.token).sid },
      data: { expires_at: new Date(Date.now() - SECOND_MS) },
    });

    const response = await refresh(viewer.cookie);

    expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
    expect(response.get('Set-Cookie')).toBeUndefined();
  });

  it('puts a changed role in the next refreshed token', async () => {
    const credentials = { email: `${randomUUID()}@otoqi.test`, password: randomUUID() };
    const { id } = await prisma.user.create({
      data: {
        email: credentials.email,
        password_hash: await hash(credentials.password, ARGON2_OPTIONS),
        role: Role.admin,
      },
      select: { id: true },
    });
    onTestFinished(async () => {
      await prisma.user.delete({ where: { id } });
    });
    const admin = await loginWith(app, credentials);
    await prisma.user.update({ where: { id }, data: { role: Role.viewer } });

    const response = await refresh(admin.cookie);

    expect(response.status).toBe(HttpStatus.OK);
    expect(response.body).toMatchObject({
      role: Role.viewer,
      permissions: permissionsOf(Role.viewer),
    });
    expect(claimsOf(tokenOf(response)).role).toBe(Role.viewer);
  });
});

import { randomBytes } from 'node:crypto';
import { HttpStatus } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { API_ROOT } from '../src/app.constants.js';
import { SECOND_MS } from '../src/common/constants/time.constants.js';
import { ERROR_MESSAGES } from '../src/common/errors/error-messages.js';
import { JWT_SECRET_MIN_BYTES } from '../src/config/config.constants.js';
import { PrismaService } from '../src/database/prisma.service.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { Role } from '../src/generated/prisma/enums.js';
import type { AccessTokenClaims } from '../src/modules/auth/types/access-token-claims.js';
import { Permission } from '../src/modules/authorization/permission.enum.js';
import { rolesGranting } from '../src/modules/authorization/role-permissions.js';
import { ACCESS_ROUTE, AccessPath } from './access.constants.js';
import { AccessController } from './access.controller.js';
import { createTestApp } from './app.factory.js';
import { authorization, claimsOf, loginAs, signTestToken } from './helpers.js';

const UNAUTHORIZED_BODY = JSON.stringify({ error: ERROR_MESSAGES.unauthorized });

const REFUSED_TOKENS: {
  name: string;
  headers: (claims: AccessTokenClaims) => Record<string, string>;
}[] = [
  { name: 'no Authorization header', headers: () => ({}) },
  { name: 'a Basic scheme', headers: (claims) => authorization(signTestToken(claims), 'Basic') },
  {
    name: 'an expired token',
    headers: (claims) => authorization(signTestToken(claims, { expiresIn: 0 })),
  },
  {
    name: 'a token signed with another secret',
    headers: (claims) =>
      authorization(signTestToken(claims, { secret: randomBytes(JWT_SECRET_MIN_BYTES) })),
  },
  {
    name: 'an unsigned token (alg: none)',
    headers: (claims) => authorization(signTestToken(claims, { algorithm: 'none' })),
  },
  {
    name: 'HS512 with the right secret',
    headers: (claims) => authorization(signTestToken(claims, { algorithm: 'HS512' })),
  },
  {
    name: 'a session id that is not a UUID',
    headers: (claims) => authorization(signTestToken({ ...claims, sid: 'session-1' })),
  },
];

const ENDED_SESSIONS: { name: string; end: () => Prisma.SessionUpdateInput }[] = [
  { name: 'revoked', end: () => ({ revoked_at: new Date() }) },
  { name: 'expired', end: () => ({ expires_at: new Date(Date.now() - SECOND_MS) }) },
];

describe('access', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let viewerToken: string;

  const reach = (path: AccessPath, headers: Record<string, string> = {}) =>
    request(app.getHttpServer()).get(`${API_ROOT}/${ACCESS_ROUTE}/${path}`).set(headers);

  beforeAll(async () => {
    app = await createTestApp({ controllers: [AccessController] });
    prisma = app.get(PrismaService);
    ({ token: viewerToken } = await loginAs(app, Role.viewer));
  });

  afterAll(async () => {
    await app.close();
  });

  it('lets a viewer read', async () => {
    const response = await reach(AccessPath.Readable, authorization(viewerToken));

    expect(response.status).toBe(HttpStatus.OK);
  });

  it('accepts a lowercase bearer scheme', async () => {
    const response = await reach(AccessPath.Readable, authorization(viewerToken, 'bearer'));

    expect(response.status).toBe(HttpStatus.OK);
  });

  it("accepts the viewer's claims signed as the app signs them", async () => {
    const token = signTestToken(claimsOf(viewerToken));

    const response = await reach(AccessPath.Readable, authorization(token));

    expect(response.status).toBe(HttpStatus.OK);
  });

  it.each(REFUSED_TOKENS)('answers $name with 401', async ({ headers }) => {
    const response = await reach(AccessPath.Readable, headers(claimsOf(viewerToken)));

    expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
    expect(response.text).toBe(UNAUTHORIZED_BODY);
  });

  it("refuses a viewer an admin-only route with the contract's 403", async () => {
    const response = await reach(AccessPath.AdminOnly, authorization(viewerToken));

    expect(response.status).toBe(HttpStatus.FORBIDDEN);
    expect(response.text).toBe(
      JSON.stringify({
        error: ERROR_MESSAGES.forbidden(rolesGranting(Permission.TransportsUpdateStatus)),
      }),
    );
  });

  it("authorizes the session user's role, never the role a token claims", async () => {
    const token = signTestToken({ ...claimsOf(viewerToken), role: Role.admin });

    const response = await reach(AccessPath.AdminOnly, authorization(token));

    expect(response.status).toBe(HttpStatus.FORBIDDEN);
  });

  it.each(ENDED_SESSIONS)('refuses a token whose session is $name', async ({ end }) => {
    const { token } = await loginAs(app, Role.viewer);
    await prisma.session.update({ where: { id: claimsOf(token).sid }, data: end() });

    const response = await reach(AccessPath.Readable, authorization(token));

    expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
    expect(response.text).toBe(UNAUTHORIZED_BODY);
  });
});

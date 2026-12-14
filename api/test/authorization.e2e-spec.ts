import { HttpStatus } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { API_ROOT } from '../src/app.constants.js';
import { ERROR_MESSAGES } from '../src/common/errors/error-messages.js';
import { Role } from '../src/generated/prisma/enums.js';
import { ACCESS_ROUTE, AccessPath } from './access.constants.js';
import { AccessController } from './access.controller.js';
import { createTestApp } from './app.factory.js';
import { authorization, loginAs } from './helpers.js';

describe('authorization', () => {
  let app: NestExpressApplication;
  let viewerToken: string;

  const reach = (path: AccessPath, headers: Record<string, string> = {}) =>
    request(app.getHttpServer()).get(`${API_ROOT}/${ACCESS_ROUTE}/${path}`).set(headers);

  beforeAll(async () => {
    app = await createTestApp({ controllers: [AccessController] });
    ({ token: viewerToken } = await loginAs(app, Role.viewer));
  });

  afterAll(async () => {
    await app.close();
  });

  it('lets a public route through', async () => {
    const response = await reach(AccessPath.Public);

    expect(response.status).toBe(HttpStatus.OK);
  });

  it('refuses a protected route without an identity', async () => {
    const response = await reach(AccessPath.Readable);

    expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
    expect(response.text).toBe(JSON.stringify({ error: ERROR_MESSAGES.unauthorized }));
  });

  it('refuses a route that declares no permission', async () => {
    const response = await reach(AccessPath.Undeclared, authorization(viewerToken));

    expect(response.status).toBe(HttpStatus.FORBIDDEN);
    expect(response.text).toBe(JSON.stringify({ error: ERROR_MESSAGES.forbidden([]) }));
  });
});

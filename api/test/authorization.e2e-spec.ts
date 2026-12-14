import { HttpStatus } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ERROR_MESSAGES } from '../src/common/errors/error-messages.js';
import { Permission } from '../src/modules/authorization/permission.enum.js';
import { rolesGranting } from '../src/modules/authorization/role-permissions.js';
import { ACCESS_ROUTE, AccessController, AccessPath } from './access.controller.js';
import { API_ROOT, createTestApp } from './app.factory.js';

describe('authorization', () => {
  let app: NestExpressApplication;

  const reach = (path: AccessPath) =>
    request(app.getHttpServer()).get(`${API_ROOT}/${ACCESS_ROUTE}/${path}`);

  beforeAll(async () => {
    app = await createTestApp({ controllers: [AccessController] });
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

    expect(response.status).toBe(HttpStatus.FORBIDDEN);
    expect(response.text).toBe(
      JSON.stringify({ error: ERROR_MESSAGES.forbidden(rolesGranting(Permission.TransportsRead)) }),
    );
  });

  it('refuses a route that declares no permission', async () => {
    const response = await reach(AccessPath.Undeclared);

    expect(response.status).toBe(HttpStatus.FORBIDDEN);
    expect(response.text).toBe(JSON.stringify({ error: ERROR_MESSAGES.forbidden([]) }));
  });
});

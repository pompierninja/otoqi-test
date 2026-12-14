import type { NestExpressApplication } from '@nestjs/platform-express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/database/prisma.service.js';
import { createTestApp } from './app.factory.js';

describe('database', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves the migrated schema', async () => {
    const prisma = app.get(PrismaService);

    await expect(prisma.transport.count()).resolves.toBe(0);
    await expect(prisma.user.count()).resolves.toBe(0);
  });
});

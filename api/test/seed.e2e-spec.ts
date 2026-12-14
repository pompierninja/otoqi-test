import type { NestExpressApplication } from '@nestjs/platform-express';
import { needsRehash, verify } from 'argon2';
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from 'vitest';
import { PrismaService } from '../src/database/prisma.service.js';
import { DEMO_USERS } from '../src/database/demo-users.js';
import { seedDatabase } from '../src/database/seed.js';
import { type Country, TransportStatus } from '../src/generated/prisma/enums.js';
import { ARGON2_OPTIONS } from '../src/modules/auth/auth.constants.js';
import { createTestApp } from './app.factory.js';

const BRIEF_DISTRIBUTION: Record<Country, number> = { FR: 72, DE: 59, ES: 57, IT: 42 };

describe('seed', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const countRows = () => Promise.all([prisma.transport.count(), prisma.user.count()]);

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  it("loads the 230 transports with the brief's distribution", async () => {
    const countries = await prisma.transport.groupBy({ by: ['country'], _count: { _all: true } });

    expect(
      Object.fromEntries(countries.map(({ country, _count }) => [country, _count._all])),
    ).toEqual(BRIEF_DISTRIBUTION);
  });

  it.each(DEMO_USERS)(
    'loads the $role account with its password hashed under ARGON2_OPTIONS',
    async ({ email, password, role }) => {
      const user = await prisma.user.findUniqueOrThrow({
        where: { email },
        select: { role: true, password_hash: true },
      });

      expect(user.role).toBe(role);
      await expect(verify(user.password_hash, password)).resolves.toBe(true);
      expect(needsRehash(user.password_hash, ARGON2_OPTIONS)).toBe(false);
    },
  );

  it("is idempotent and keeps an admin's change", async () => {
    const { id, status } = await prisma.transport.findFirstOrThrow({
      select: { id: true, status: true },
    });
    const changed =
      status === TransportStatus.atRisk ? TransportStatus.Finish : TransportStatus.atRisk;
    await prisma.transport.update({ where: { id }, data: { status: changed } });
    onTestFinished(async () => {
      await prisma.transport.update({ where: { id }, data: { status } });
    });
    const rowsBefore = await countRows();

    await seedDatabase(prisma);

    await expect(countRows()).resolves.toEqual(rowsBefore);
    await expect(
      prisma.transport.findUniqueOrThrow({ where: { id }, select: { status: true } }),
    ).resolves.toEqual({ status: changed });
  });
});

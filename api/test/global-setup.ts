import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { PrismaPg } from '@prisma/adapter-pg';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';
import { seedDatabase } from '../src/database/seed.js';
import { PrismaClient } from '../src/generated/prisma/client.js';

// The compose database's image: names sort by en_US.utf8 here as they do in production.
const POSTGRES_IMAGE = 'postgres:17-trixie';

declare module 'vitest' {
  export interface ProvidedContext {
    databaseEnvironment: Record<string, string>;
  }
}

export default async function setup(project: TestProject) {
  const container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
  const databaseEnvironment = {
    DATABASE_HOST: container.getHost(),
    DATABASE_PORT: String(container.getPort()),
    DATABASE_USER: container.getUsername(),
    DATABASE_PASSWORD: container.getPassword(),
    DATABASE_NAME: container.getDatabase(),
  };
  await promisify(execFile)('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, ...databaseEnvironment },
  });
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: container.getConnectionUri() }),
  });
  await seedDatabase(prisma);
  await prisma.$disconnect();
  project.provide('databaseEnvironment', databaseEnvironment);
  return () => container.stop();
}

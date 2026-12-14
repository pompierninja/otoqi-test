import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';

const POSTGRES_IMAGE = 'postgres:17-alpine';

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
  project.provide('databaseEnvironment', databaseEnvironment);
  return () => container.stop();
}

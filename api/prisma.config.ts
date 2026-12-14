import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';
import { DEFAULT_DATABASE_PORT } from './src/database/database.constants.js';
import { databaseUrl } from './src/database/database-url.js';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Every command loads this file; `prisma generate` runs at build time, where no database exists.
  datasource:
    process.env.DATABASE_HOST === undefined
      ? undefined
      : {
          url: databaseUrl({
            DATABASE_HOST: process.env.DATABASE_HOST,
            DATABASE_PORT: Number(process.env.DATABASE_PORT ?? DEFAULT_DATABASE_PORT),
            DATABASE_USER: env('DATABASE_USER'),
            DATABASE_PASSWORD: env('DATABASE_PASSWORD'),
            DATABASE_NAME: env('DATABASE_NAME'),
          }),
        },
});

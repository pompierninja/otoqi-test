import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { databaseUrlFromEnvironment } from './src/database/database-url.js';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Every command loads this file; `prisma generate` runs at build time, where no database exists.
  datasource:
    process.env.DATABASE_HOST === undefined
      ? undefined
      : { url: databaseUrlFromEnvironment(process.env) },
});

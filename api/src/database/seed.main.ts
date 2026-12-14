import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { SEED_POOL_SIZE } from './database.constants.js';
import { databaseUrlFromEnvironment } from './database-url.js';
import { seedDatabase } from './seed.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: databaseUrlFromEnvironment(process.env),
    max: SEED_POOL_SIZE,
  }),
});
// A failure propagates past the disconnect: Node prints it and exits with code 1.
try {
  await seedDatabase(prisma);
} finally {
  await prisma.$disconnect();
}

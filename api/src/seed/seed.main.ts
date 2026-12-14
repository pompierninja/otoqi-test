import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { databaseUrlFromEnvironment } from '../database/database-url.js';
import { PrismaClient } from '../generated/prisma/client.js';
import { seedDatabase } from './seed.js';

// The release job runs beside the API's 18 connections, and the seed sends one statement at a time.
const SEED_POOL_SIZE = 1;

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

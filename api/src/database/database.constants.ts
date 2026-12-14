export const DEFAULT_DATABASE_PORT = 5432;
// Per instance; 3 instances × 2 revisions mid-deploy make 18, under Cloud SQL's smallest tier.
export const DB_POOL_SIZE = 3;
// The release job runs beside those 18, and the seed sends one statement at a time.
export const SEED_POOL_SIZE = 1;
// Prisma's code for a write whose target row does not exist.
export const PRISMA_RECORD_NOT_FOUND = 'P2025';

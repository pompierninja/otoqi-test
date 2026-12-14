export const DEFAULT_DATABASE_PORT = 5432;
// Per instance; 3 instances × 2 revisions mid-deploy make 18, under Cloud SQL's smallest tier.
export const DB_POOL_SIZE = 3;

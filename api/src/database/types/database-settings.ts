import type { EnvironmentVariables } from '../../config/environment-variables.js';

export type DatabaseSettings = Pick<
  EnvironmentVariables,
  'DATABASE_HOST' | 'DATABASE_PORT' | 'DATABASE_USER' | 'DATABASE_PASSWORD' | 'DATABASE_NAME'
>;

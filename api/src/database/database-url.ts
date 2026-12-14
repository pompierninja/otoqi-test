import type { EnvironmentVariables } from '../config/env.validation.js';
import { DEFAULT_DATABASE_PORT } from './database.constants.js';

const SCHEME = 'postgresql';
const SOCKET_DIRECTORY_PREFIX = '/';
// With a host parameter, pg and Prisma ignore the authority's host, which a URL still requires.
const SOCKET_AUTHORITY_HOST = 'localhost';
const SOCKET_HOST_PARAMETER = 'host';

type DatabaseSettings = Pick<
  EnvironmentVariables,
  'DATABASE_HOST' | 'DATABASE_PORT' | 'DATABASE_USER' | 'DATABASE_PASSWORD' | 'DATABASE_NAME'
>;

export function databaseUrl(env: DatabaseSettings): string {
  const user = encodeURIComponent(env.DATABASE_USER);
  const password = encodeURIComponent(env.DATABASE_PASSWORD);
  const isSocket = env.DATABASE_HOST.startsWith(SOCKET_DIRECTORY_PREFIX);
  const host = isSocket ? SOCKET_AUTHORITY_HOST : env.DATABASE_HOST;
  const url = `${SCHEME}://${user}:${password}@${host}:${env.DATABASE_PORT}/${env.DATABASE_NAME}`;
  return isSocket
    ? `${url}?${SOCKET_HOST_PARAMETER}=${encodeURIComponent(env.DATABASE_HOST)}`
    : url;
}

// For the Prisma CLI and the seed, which run outside Nest with the database variables alone.
export function databaseUrlFromEnvironment(environment: NodeJS.ProcessEnv): string {
  return databaseUrl({
    DATABASE_HOST: required(environment, 'DATABASE_HOST'),
    DATABASE_PORT: Number(environment.DATABASE_PORT ?? DEFAULT_DATABASE_PORT),
    DATABASE_USER: required(environment, 'DATABASE_USER'),
    DATABASE_PASSWORD: required(environment, 'DATABASE_PASSWORD'),
    DATABASE_NAME: required(environment, 'DATABASE_NAME'),
  });
}

function required(environment: NodeJS.ProcessEnv, name: keyof DatabaseSettings): string {
  const value = environment[name];
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

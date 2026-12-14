import type { EnvironmentVariables } from '../config/env.validation.js';

const SCHEME = 'postgresql';
const SOCKET_DIRECTORY_PREFIX = '/';
// With a host parameter, pg and Prisma ignore the authority's host, which a URL still requires.
const SOCKET_AUTHORITY_HOST = 'localhost';
const SOCKET_HOST_PARAMETER = 'host';

export function databaseUrl(
  env: Pick<
    EnvironmentVariables,
    'DATABASE_HOST' | 'DATABASE_PORT' | 'DATABASE_USER' | 'DATABASE_PASSWORD' | 'DATABASE_NAME'
  >,
): string {
  const user = encodeURIComponent(env.DATABASE_USER);
  const password = encodeURIComponent(env.DATABASE_PASSWORD);
  const isSocket = env.DATABASE_HOST.startsWith(SOCKET_DIRECTORY_PREFIX);
  const host = isSocket ? SOCKET_AUTHORITY_HOST : env.DATABASE_HOST;
  const url = `${SCHEME}://${user}:${password}@${host}:${env.DATABASE_PORT}/${env.DATABASE_NAME}`;
  return isSocket
    ? `${url}?${SOCKET_HOST_PARAMETER}=${encodeURIComponent(env.DATABASE_HOST)}`
    : url;
}

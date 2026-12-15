import { AppPath } from '../app.constants';

// A path starts with one slash; two, or a slash and a backslash, start another host's address.
const PATH_PREFIX = '/';
const HOST_PREFIXES = ['//', '/\\'];

/** `next` if the URL parser reads it as a page of `origin`, else home: never another site. */
export function safeNextPath(next: string | null, origin: string): string {
  if (
    next === null ||
    !next.startsWith(PATH_PREFIX) ||
    HOST_PREFIXES.some((prefix) => next.startsWith(prefix))
  ) {
    return AppPath.Home;
  }
  const url = new URL(next, origin);
  return url.origin === origin ? `${url.pathname}${url.search}${url.hash}` : AppPath.Home;
}

import type { PageQuery } from './dto/page.query.js';

const CURSOR_PARAM = 'cursor' satisfies keyof PageQuery;
// RFC 8288's registered relation for the page that follows.
const NEXT_RELATION = 'next';
// URL parses absolute URLs only: this origin is added to read the request's path, then dropped.
const PLACEHOLDER_ORIGIN = 'http://placeholder.invalid';

// This request again with the next cursor. Only its path and query are kept, never a host, which
// the client controls: the reference is root-relative, as RFC 8288 allows.
export function nextLink(requestUrl: string, cursor: string): string {
  const url = new URL(requestUrl, PLACEHOLDER_ORIGIN);
  url.searchParams.set(CURSOR_PARAM, cursor);
  return `<${url.pathname}${url.search}>; rel="${NEXT_RELATION}"`;
}

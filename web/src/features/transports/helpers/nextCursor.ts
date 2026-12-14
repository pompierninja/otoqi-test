import { CURSOR_PARAM } from '../transports.constants';

// The one form the API writes: a single link, to the next page.
const NEXT_LINK = /^<([^>]+)>; rel="next"$/;
// Only the target's query is read, so any base resolves a relative target.
const ANY_BASE = 'http://localhost';

export function nextCursor(link: string | null): string | null {
  const target = link?.match(NEXT_LINK)?.[1];
  return target === undefined ? null : new URL(target, ANY_BASE).searchParams.get(CURSOR_PARAM);
}

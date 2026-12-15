import { CURSOR_PARAM } from '../pagination.constants';

// The one form the API writes: a single link, to the next page.
const NEXT_LINK = /^<([^>]+)>; rel="next"$/;
// Only the target's query is read, so any base resolves a relative target.
const ANY_BASE = 'http://localhost';

/** The cursor of the API's next-page Link header, or null on the last page or any other form. */
export function nextCursor(link: string | null): string | null {
  const target = link?.match(NEXT_LINK)?.[1];
  return target === undefined ? null : new URL(target, ANY_BASE).searchParams.get(CURSOR_PARAM);
}

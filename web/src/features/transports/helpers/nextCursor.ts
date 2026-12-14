import { CURSOR_PARAM } from '../transports.constants';

// Each link of an RFC 8288 Link header: its <target>, then its parameters up to the next link.
const LINK_VALUE = /<([^>]*)>([^<]*)/g;
const REL_PARAM = /;\s*rel\s*=\s*"?([^";,]*)"?/i;
const WHITESPACE = /\s+/;
const NEXT_RELATION = 'next';
// Only the target's query is read, so any base resolves a relative target.
const ANY_BASE = 'http://localhost';

export function nextCursor(link: string | null): string | null {
  if (link === null) {
    return null;
  }
  for (const [, target, params] of link.matchAll(LINK_VALUE)) {
    // A relation is case-insensitive, and rel may name several.
    const relations = REL_PARAM.exec(params)?.[1].toLowerCase().split(WHITESPACE) ?? [];
    if (relations.includes(NEXT_RELATION)) {
      return new URL(target, ANY_BASE).searchParams.get(CURSOR_PARAM);
    }
  }
  return null;
}

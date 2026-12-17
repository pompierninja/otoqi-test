import { SEARCH_MAX_LENGTH, SEARCHABLE } from '../transports.constants';

/** A search as the API takes it, trimmed; undefined when blank, sign-only or too long. */
export function searchTerm(text: string | null | undefined): string | undefined {
  const term = text?.trim();
  if (!term || !SEARCHABLE.test(term) || term.length > SEARCH_MAX_LENGTH) {
    return undefined;
  }
  return term;
}

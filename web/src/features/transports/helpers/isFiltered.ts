import type { TransportFilters } from '../types/transportFilters';

// No search, and a filter left at "All", are undefined.
export function isFiltered({ q, status, country }: TransportFilters): boolean {
  return q !== undefined || status !== undefined || country !== undefined;
}

import type { TransportFilters } from '../types/transportFilters';

// A filter left at "All" is undefined.
export function isFiltered({ status, country }: TransportFilters): boolean {
  return status !== undefined || country !== undefined;
}

import type { TransportQuery } from '../types/transportQuery';

/** The defined values as parameters, in order: "All" and a first page's cursor are left out. */
export function toSearchParams(query: Partial<TransportQuery>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined) {
      params.set(name, String(value));
    }
  }
  return params;
}

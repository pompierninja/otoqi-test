import {
  COUNTRIES,
  DEFAULT_SORT,
  SORT_KEYS,
  SORT_ORDERS,
  TRANSPORT_STATUSES,
} from '../transports.constants';
import type { TransportListView } from '../types/transportListView';
import type { TransportSearch } from '../types/transportSearch';
import { findOption } from './findOption';
import { searchTerm } from './searchTerm';

/** The list's view read from its URL; a value the API would refuse falls back to its default. */
export function parseListView(search: URLSearchParams): TransportListView {
  const { q, status, country, sort, order }: Partial<Record<keyof TransportSearch, string>> =
    Object.fromEntries(search);
  return {
    filters: {
      q: searchTerm(q),
      status: findOption(TRANSPORT_STATUSES, status),
      country: findOption(COUNTRIES, country),
    },
    sort: {
      key: findOption(SORT_KEYS, sort) ?? DEFAULT_SORT.key,
      order: findOption(SORT_ORDERS, order) ?? DEFAULT_SORT.order,
    },
  };
}

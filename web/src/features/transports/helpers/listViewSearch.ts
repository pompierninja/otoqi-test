import { DEFAULT_SORT } from '../transports.constants';
import type { TransportListView } from '../types/transportListView';
import { toSearchParams } from './toSearchParams';

/** The list's view as URL parameters, in the API's names and order, each default left out. */
export function listViewSearch({ filters, sort }: TransportListView): URLSearchParams {
  return toSearchParams({
    q: filters.q,
    status: filters.status,
    country: filters.country,
    sort: sort.key === DEFAULT_SORT.key ? undefined : sort.key,
    order: sort.order === DEFAULT_SORT.order ? undefined : sort.order,
  });
}

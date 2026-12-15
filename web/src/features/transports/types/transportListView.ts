import type { Sort } from './sort';
import type { TransportFilters } from './transportFilters';

export interface TransportListView {
  filters: TransportFilters;
  sort: Sort;
}

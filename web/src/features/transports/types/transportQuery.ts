import type { PageQuery } from '../../../shared/pagination/types/pageQuery';
import type { SortKey } from './sortKey';
import type { SortOrder } from './sortOrder';
import type { TransportFilters } from './transportFilters';

// The list's parameters, under the API's own names. A type, not an interface: Object.entries then
// reads its values' types.
export type TransportQuery = TransportFilters &
  PageQuery & {
    sort: SortKey;
    order: SortOrder;
  };

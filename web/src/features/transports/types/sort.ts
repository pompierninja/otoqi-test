import type { SortKey } from './sortKey';
import type { SortOrder } from './sortOrder';

export interface Sort {
  key: SortKey;
  order: SortOrder;
}

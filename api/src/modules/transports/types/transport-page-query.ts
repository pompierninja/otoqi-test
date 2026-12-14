import type { PagePosition } from '../../../common/pagination/types/page-position.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { TransportField } from './transport-field.js';
import type { TransportFilters } from './transport-filters.js';

export interface TransportPageQuery extends TransportFilters {
  sort: TransportField;
  order: Prisma.SortOrder;
  limit: number;
  after?: PagePosition;
}

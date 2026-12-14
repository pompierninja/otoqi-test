import { PAGE_SIZE } from '../pagination.constants';
import { PAGINATION_COPY } from '../pagination.copy';

// The pages before this one were full when they were read. The range ends at the rows this one
// holds: once rows leave the filter, the total no longer tells.
export function rangeLabel(pageIndex: number, rowCount: number, total: number): string {
  const rowsBefore = pageIndex * PAGE_SIZE;
  return PAGINATION_COPY.range(rowsBefore + 1, rowsBefore + rowCount, total);
}

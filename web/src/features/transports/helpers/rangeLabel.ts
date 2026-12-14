import { PAGE_SIZE } from '../transports.constants';
import { PAGINATION_COPY } from '../transports.copy';

// Every keyset page but the last is full, so the range follows from the page's place alone, even
// while the rows of the page before it still show.
export function rangeLabel(pageIndex: number, total: number): string {
  const rowsBefore = pageIndex * PAGE_SIZE;
  return PAGINATION_COPY.range(rowsBefore + 1, Math.min(rowsBefore + PAGE_SIZE, total), total);
}

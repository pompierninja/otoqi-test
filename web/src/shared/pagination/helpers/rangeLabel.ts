import { PAGE_SIZE } from '../pagination.constants';
import { PAGINATION_COPY } from '../pagination.copy';

/** The range on screen and the total; it ends at this page's rows, as rows may leave the filter. */
export function rangeLabel(pageIndex: number, rowCount: number, total: number): string {
  const rowsBefore = pageIndex * PAGE_SIZE;
  return PAGINATION_COPY.range(rowsBefore + 1, rowsBefore + rowCount, total);
}

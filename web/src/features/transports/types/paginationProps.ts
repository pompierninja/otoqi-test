export interface PaginationProps {
  pageIndex: number;
  // The rows of the page on screen, never none: an empty page shows its empty state instead.
  rowCount: number;
  total: number;
  // Null on the last page, or while the next page is not known yet.
  nextCursor: string | null;
  onPrevious: () => void;
  onNext: (cursor: string) => void;
}

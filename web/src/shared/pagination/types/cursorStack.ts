export interface CursorStack {
  // The page on screen's cursor; undefined on the first page.
  cursor: string | undefined;
  pageIndex: number;
  goToNext: (cursor: string) => void;
  goToPrevious: () => void;
  goToFirst: () => void;
}

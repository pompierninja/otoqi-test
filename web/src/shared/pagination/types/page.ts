// One page of a list as the API pages it: its rows, the total of every page, the next one's cursor.
export interface Page<T> {
  items: T[];
  total: number;
  // Null on the last page.
  nextCursor: string | null;
}

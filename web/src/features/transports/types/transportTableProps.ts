import type { Sort } from './sort';
import type { Transport } from './transport';

export interface TransportTableProps {
  // Undefined until the first page arrives: skeleton rows hold its place.
  transports: Transport[] | undefined;
  // The rows on screen are the page before, while the one asked for loads.
  stale: boolean;
  sort: Sort;
  onSortChange: (sort: Sort) => void;
}

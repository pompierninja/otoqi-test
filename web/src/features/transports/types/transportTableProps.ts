import type { Sort } from './sort';
import type { Transport } from './transport';

export interface TransportTableProps {
  transports: Transport[];
  sort: Sort;
  onSortChange: (sort: Sort) => void;
}

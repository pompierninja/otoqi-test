import type { TransportFilters } from './transportFilters';

export interface FilterBarProps {
  filters: TransportFilters;
  onChange: (filters: TransportFilters) => void;
  onSearch: (q: string | undefined) => void;
}

import type { TransportFilters } from '../types/transportFilters';
import type { TransportQuery } from '../types/transportQuery';

export const transportKeys = {
  all: ['transports'] as const,
  list: (query: TransportQuery) => [...transportKeys.all, 'list', query] as const,
  count: (filters: TransportFilters) => [...transportKeys.all, 'count', filters] as const,
};

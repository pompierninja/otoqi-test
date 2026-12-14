import type { TransportQuery } from '../types/transportQuery';

export const transportKeys = {
  all: ['transports'] as const,
  list: (query: TransportQuery) => [...transportKeys.all, 'list', query] as const,
};

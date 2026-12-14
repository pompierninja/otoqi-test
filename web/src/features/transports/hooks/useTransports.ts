import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { transportKeys } from '../api/transportKeys';
import { transportsApi } from '../api/transportsApi';
import { REFETCH_INTERVAL_MS } from '../transports.constants';
import type { TransportQuery } from '../types/transportQuery';

export function useTransports(query: TransportQuery) {
  return useQuery({
    queryKey: transportKeys.list(query),
    queryFn: () => transportsApi.list(query),
    // The page on screen stays while the next filter, sort or page loads.
    placeholderData: keepPreviousData,
    refetchInterval: REFETCH_INTERVAL_MS,
  });
}

import { queryOptions, useQueries } from '@tanstack/react-query';
import { transportKeys } from '../api/transportKeys';
import { transportsApi } from '../api/transportsApi';
import { AT_RISK_FILTERS, REFETCH_INTERVAL_MS } from '../transports.constants';
import type { TransportFilters } from '../types/transportFilters';

const ALL_TRANSPORTS: TransportFilters = {};

export function useTransportCounts() {
  return useQueries({
    queries: [countQuery(ALL_TRANSPORTS), countQuery(AT_RISK_FILTERS)],
    combine: ([total, atRisk]) => ({
      total: total.data,
      atRisk: atRisk.data,
      isPending: total.isPending || atRisk.isPending,
      isError: total.isError || atRisk.isError,
    }),
  });
}

function countQuery(filters: TransportFilters) {
  return queryOptions({
    queryKey: transportKeys.count(filters),
    queryFn: () => transportsApi.count(filters),
    refetchInterval: REFETCH_INTERVAL_MS,
  });
}

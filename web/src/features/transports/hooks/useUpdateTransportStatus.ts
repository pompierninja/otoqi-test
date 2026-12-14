import { useMutation, useQueryClient } from '@tanstack/react-query';
import { transportKeys } from '../api/transportKeys';
import { transportsApi } from '../api/transportsApi';
import type { Transport } from '../types/transport';

export function useUpdateTransportStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: Pick<Transport, 'id' | 'status'>) =>
      transportsApi.updateStatus(id, status),
    // Returned, so the change stays pending until the list has refetched: the row never shows the
    // old status again.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: transportKeys.all }),
  });
}

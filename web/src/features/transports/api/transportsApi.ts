import { readPage } from '../../../shared/pagination/helpers/readPage';
import type { Page } from '../../../shared/pagination/types/page';
import { authorizedFetch, authorizedResponse } from '../../auth/session/authorizedFetch';
import { TRANSPORTS_PATH } from '../transports.constants';
import type { Transport } from '../types/transport';
import type { TransportQuery } from '../types/transportQuery';
import type { TransportStatus } from '../types/transportStatus';

export const transportsApi = {
  async list(query: TransportQuery): Promise<Page<Transport>> {
    return readPage(
      await authorizedResponse<Transport[]>(`${TRANSPORTS_PATH}?${searchParams(query)}`),
    );
  },

  updateStatus(id: string, status: TransportStatus): Promise<Transport> {
    return authorizedFetch<Transport>(`${TRANSPORTS_PATH}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
};

// A filter left at "All" and the first page's cursor are undefined: their parameters are left out.
function searchParams(query: TransportQuery): URLSearchParams {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined) {
      params.set(name, String(value));
    }
  }
  return params;
}

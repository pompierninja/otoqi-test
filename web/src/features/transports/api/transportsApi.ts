import { readPage } from '../../../shared/pagination/helpers/readPage';
import type { Page } from '../../../shared/pagination/types/page';
import { authorizedFetch } from '../../auth/session/authorizedFetch';
import { TRANSPORTS_PATH } from '../transports.constants';
import type { Transport } from '../types/transport';
import type { TransportQuery } from '../types/transportQuery';
import type { TransportStatus } from '../types/transportStatus';

export const transportsApi = {
  async list(query: TransportQuery): Promise<Page<Transport>> {
    return readPage(
      await authorizedFetch<Transport[]>(`${TRANSPORTS_PATH}?${searchParams(query)}`),
    );
  },

  async updateStatus(id: string, status: TransportStatus): Promise<Transport> {
    const { body } = await authorizedFetch<Transport>(
      `${TRANSPORTS_PATH}/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
    );
    return body;
  },
};

/** The defined values as parameters: a filter at "All" and the first page's cursor are left out. */
function searchParams(query: TransportQuery): URLSearchParams {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined) {
      params.set(name, String(value));
    }
  }
  return params;
}

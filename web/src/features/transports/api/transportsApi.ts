import { readPage } from '../../../shared/pagination/helpers/readPage';
import { totalCount } from '../../../shared/pagination/helpers/totalCount';
import { MIN_PAGE_SIZE } from '../../../shared/pagination/pagination.constants';
import type { Page } from '../../../shared/pagination/types/page';
import { authorizedFetch } from '../../auth/session/authorizedFetch';
import { toSearchParams } from '../helpers/toSearchParams';
import { TRANSPORTS_PATH } from '../transports.constants';
import type { Transport } from '../types/transport';
import type { TransportFilters } from '../types/transportFilters';
import type { TransportQuery } from '../types/transportQuery';
import type { TransportStatus } from '../types/transportStatus';

export const transportsApi = {
  async list(query: TransportQuery): Promise<Page<Transport>> {
    return readPage(
      await authorizedFetch<Transport[]>(`${TRANSPORTS_PATH}?${toSearchParams(query)}`),
    );
  },

  async count(filters: TransportFilters): Promise<number> {
    const query = toSearchParams({ ...filters, limit: MIN_PAGE_SIZE });
    const { headers } = await authorizedFetch<Transport[]>(`${TRANSPORTS_PATH}?${query}`);
    return totalCount(headers);
  },

  async updateStatus(id: string, status: TransportStatus): Promise<Transport> {
    const { body } = await authorizedFetch<Transport>(
      `${TRANSPORTS_PATH}/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
    );
    return body;
  },
};

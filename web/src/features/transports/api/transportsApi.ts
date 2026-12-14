import { authorizedFetch, authorizedResponse } from '../../auth/session/authorizedFetch';
import { nextCursor } from '../helpers/nextCursor';
import { totalCount } from '../helpers/totalCount';
import { LINK_HEADER, TRANSPORTS_PATH } from '../transports.constants';
import type { Transport } from '../types/transport';
import type { TransportPage } from '../types/transportPage';
import type { TransportQuery } from '../types/transportQuery';
import type { TransportStatus } from '../types/transportStatus';

export const transportsApi = {
  async list(query: TransportQuery): Promise<TransportPage> {
    const { body, headers } = await authorizedResponse<Transport[]>(
      `${TRANSPORTS_PATH}?${searchParams(query)}`,
    );
    return {
      transports: body,
      total: totalCount(headers),
      nextCursor: nextCursor(headers.get(LINK_HEADER)),
    };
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

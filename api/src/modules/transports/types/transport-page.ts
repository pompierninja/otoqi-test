import type { TransportResponse } from '../dto/transport.response.js';

export interface TransportPage {
  transports: TransportResponse[];
  total: number;
  hasNext: boolean;
}

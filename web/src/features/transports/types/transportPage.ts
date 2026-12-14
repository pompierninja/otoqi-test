import type { Transport } from './transport';

export interface TransportPage {
  transports: Transport[];
  total: number;
  nextCursor: string | null;
}

import type { Transport } from '../../../generated/prisma/client.js';

export interface TransportFilters extends Partial<Pick<Transport, 'status' | 'country'>> {
  q?: string;
}

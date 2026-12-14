import type { Transport } from '../../../generated/prisma/client.js';

export type TransportFilters = Partial<Pick<Transport, 'status' | 'country'>>;

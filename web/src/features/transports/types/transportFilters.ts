import type { Transport } from './transport';

export type TransportFilters = Partial<Pick<Transport, 'status' | 'country'>> & { q?: string };

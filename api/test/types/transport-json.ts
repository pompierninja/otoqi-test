import type { Transport } from '../../src/generated/prisma/client.js';

// A transport as the API sends it: JSON carries the instant as an ISO 8601 string.
export type TransportJson = Omit<Transport, 'scheduled_at'> & { scheduled_at: string };

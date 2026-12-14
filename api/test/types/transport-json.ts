import type { TransportResponse } from '../../src/modules/transports/dto/transport.response.js';

// A transport as the API sends it: JSON carries the instant as an ISO 8601 string.
export type TransportJson = Omit<TransportResponse, 'scheduled_at'> & { scheduled_at: string };

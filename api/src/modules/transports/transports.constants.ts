import { Country, TransportStatus } from '../../generated/prisma/enums.js';
import type { TransportResponse } from './dto/transport.response.js';
import type { TransportField } from './types/transport-field.js';

export const TRANSPORTS_ROUTE = 'transports';
export const TRANSPORT_ID_PARAM = 'id';

// The response's fields, named one by one: a column added later stays out of every response.
export const TRANSPORT_SELECT = {
  id: true,
  vehicle_plate: true,
  from_location: true,
  to_location: true,
  driver_name: true,
  status: true,
  scheduled_at: true,
  country: true,
} satisfies Record<keyof TransportResponse, true>;

// A list sorts by any field it returns, and by nothing else.
export const SORT_FIELDS = Object.keys(TRANSPORT_SELECT) as TransportField[];
export const DEFAULT_SORT: TransportField = 'scheduled_at';
// Postgres sorts an enum in its declared order, which the generated objects keep.
export const ENUM_ORDERS: Partial<Record<TransportField, readonly string[]>> = {
  status: Object.values(TransportStatus),
  country: Object.values(Country),
};

export const SEARCH_MAX_LENGTH = 64;

import { isInstant } from '../../common/pagination/page-cursor.js';
import { ENUM_ORDERS } from './transports.constants.js';
import type { TransportField } from './types/transport-field.js';

// The one field that is not text: its cursor value is an instant.
const INSTANT_FIELD: TransportField = 'scheduled_at';

// A value the sorted field can hold: what a cursor for that sort may carry.
export function isSortValue(sort: TransportField, value: string): boolean {
  if (sort === INSTANT_FIELD) {
    return isInstant(value);
  }
  const enumValues = ENUM_ORDERS[sort];
  return enumValues === undefined || enumValues.includes(value);
}

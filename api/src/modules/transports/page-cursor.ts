import type { TransportResponse } from './dto/transport.response.js';
import { CURSOR_ENCODING, ENUM_ORDERS } from './transports.constants.js';
import type { PagePosition } from './types/page-position.js';
import type { TransportField } from './types/transport-field.js';

// The one field that is not text: its cursor value is an instant, as JSON writes a Date.
const INSTANT_FIELD: TransportField = 'scheduled_at';

export function formatCursor(row: TransportResponse, sort: TransportField): string {
  const position = { value: row[sort], id: row.id };
  return Buffer.from(JSON.stringify(position)).toString(CURSOR_ENCODING);
}

// Opaque to clients, but not trusted: only a position the requested sort can hold reads back.
export function parseCursor(cursor: string, sort: TransportField): PagePosition | null {
  const position = parseJson(Buffer.from(cursor, CURSOR_ENCODING).toString());
  return isPosition(position) && holds(sort, position.value) ? position : null;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function isPosition(value: unknown): value is PagePosition {
  return (
    typeof value === 'object' &&
    value !== null &&
    'value' in value &&
    typeof value.value === 'string' &&
    'id' in value &&
    typeof value.id === 'string'
  );
}

function holds(sort: TransportField, value: string): boolean {
  if (sort === INSTANT_FIELD) {
    return isInstant(value);
  }
  const enumValues = ENUM_ORDERS[sort];
  return enumValues === undefined || enumValues.includes(value);
}

// Exactly what toISOString() writes, the form Prisma reads back.
function isInstant(value: string): boolean {
  const instant = new Date(value);
  return !Number.isNaN(instant.getTime()) && instant.toISOString() === value;
}

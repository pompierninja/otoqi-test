import { CURSOR_ENCODING } from './pagination.constants.js';
import type { PagePosition } from './types/page-position.js';

export function formatCursor<Row extends { id: string }>(row: Row, sort: keyof Row): string {
  const position = { value: row[sort], id: row.id };
  return Buffer.from(JSON.stringify(position)).toString(CURSOR_ENCODING);
}

// Opaque to clients, but not trusted: only a position whose value the requested sort can hold
// reads back.
export function parseCursor(
  cursor: string,
  isSortValue: (value: string) => boolean,
): PagePosition | null {
  const position = parseJson(Buffer.from(cursor, CURSOR_ENCODING).toString());
  return isPosition(position) && isSortValue(position.value) ? position : null;
}

// A Date's value in a cursor, exactly as JSON writes it, the form Prisma reads back.
export function isInstant(value: string): boolean {
  const instant = new Date(value);
  return !Number.isNaN(instant.getTime()) && instant.toISOString() === value;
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

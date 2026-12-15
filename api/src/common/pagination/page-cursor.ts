import { CURSOR_ENCODING } from './pagination.constants.js';
import type { PagePosition } from './types/page-position.js';

/** A row's cursor: its sort value and id as base64url JSON, which parseCursor reads back. */
export function formatCursor<Row extends { id: string }>(row: Row, sort: keyof Row): string {
  const position = { value: row[sort], id: row.id };
  return Buffer.from(JSON.stringify(position)).toString(CURSOR_ENCODING);
}

/** A cursor's position, or null: clients send it, so only a value the sort can hold reads back. */
export function parseCursor(
  cursor: string,
  isSortValue: (value: string) => boolean,
): PagePosition | null {
  const position = parseJson(Buffer.from(cursor, CURSOR_ENCODING).toString());
  return isPosition(position) && isSortValue(position.value) ? position : null;
}

/** Whether a string is a Date as JSON writes it in a cursor, the form Prisma reads back. */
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

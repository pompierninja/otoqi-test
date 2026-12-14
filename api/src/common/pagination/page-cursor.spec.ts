import { describe, expect, it } from 'vitest';
import { formatCursor, isInstant, parseCursor } from './page-cursor.js';
import { CURSOR_ENCODING } from './pagination.constants.js';

const ROW = {
  id: 'TRP-001',
  driver_name: 'Carlos García',
  scheduled_at: new Date('2025-05-18T08:00:00Z'),
};
const ANY_VALUE = () => true;
const NO_VALUE = () => false;

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString(CURSOR_ENCODING);

describe('page cursors', () => {
  it.each([
    { sort: 'driver_name', value: ROW.driver_name },
    { sort: 'scheduled_at', value: '2025-05-18T08:00:00.000Z' },
  ] as const)('reads back the position a row was written at: $sort', ({ sort, value }) => {
    expect(parseCursor(formatCursor(ROW, sort), ANY_VALUE)).toEqual({ value, id: ROW.id });
  });

  it.each([
    { name: 'text that is not base64url JSON', cursor: 'not a cursor' },
    { name: 'JSON that is not a position', cursor: encode(['García', 'TRP-001']) },
    { name: 'a position without an id', cursor: encode({ value: 'García' }) },
    { name: 'an id that is not text', cursor: encode({ value: 'García', id: 1 }) },
  ])('refuses $name', ({ cursor }) => {
    expect(parseCursor(cursor, ANY_VALUE)).toBeNull();
  });

  it('refuses a value the sort cannot hold', () => {
    expect(parseCursor(formatCursor(ROW, 'driver_name'), NO_VALUE)).toBeNull();
  });
});

describe('isInstant', () => {
  it('accepts an instant as JSON writes a Date', () => {
    expect(isInstant(ROW.scheduled_at.toJSON())).toBe(true);
  });

  it.each(['2025-05-18', '2025-05-18T08:00:00Z', 'Carlos García'])('refuses %s', (value) => {
    expect(isInstant(value)).toBe(false);
  });
});

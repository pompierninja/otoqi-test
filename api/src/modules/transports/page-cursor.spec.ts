import { describe, expect, it } from 'vitest';
import { Country, TransportStatus } from '../../generated/prisma/enums.js';
import { formatCursor, parseCursor } from './page-cursor.js';
import { CURSOR_ENCODING } from './transports.constants.js';

const ROW = {
  id: 'TRP-001',
  vehicle_plate: 'VX-658-CS',
  from_location: 'Bilbao Casco Viejo',
  to_location: 'Getxo',
  driver_name: 'Carlos García',
  status: TransportStatus.Start,
  scheduled_at: new Date('2025-05-18T08:00:00Z'),
  country: Country.ES,
};

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString(CURSOR_ENCODING);

describe('page cursors', () => {
  it.each([
    { sort: 'driver_name', value: ROW.driver_name },
    { sort: 'status', value: ROW.status },
    { sort: 'scheduled_at', value: '2025-05-18T08:00:00.000Z' },
  ] as const)('reads back the position a row was written at: $sort', ({ sort, value }) => {
    expect(parseCursor(formatCursor(ROW, sort), sort)).toEqual({ value, id: ROW.id });
  });

  it.each([
    { name: 'text that is not base64url JSON', cursor: 'not a cursor', sort: 'driver_name' },
    { name: 'JSON that is not a position', cursor: encode(['García', 'TRP-001']), sort: 'id' },
    { name: 'a position without an id', cursor: encode({ value: 'García' }), sort: 'driver_name' },
    { name: 'an id that is not text', cursor: encode({ value: 'García', id: 1 }), sort: 'id' },
    {
      name: 'a status the enum lacks',
      cursor: encode({ value: 'Done', id: ROW.id }),
      sort: 'status',
    },
    {
      name: 'a date without its time',
      cursor: encode({ value: '2025-05-18', id: ROW.id }),
      sort: 'scheduled_at',
    },
    {
      name: 'a value of another sort',
      cursor: formatCursor(ROW, 'driver_name'),
      sort: 'scheduled_at',
    },
  ] as const)('refuses $name', ({ cursor, sort }) => {
    expect(parseCursor(cursor, sort)).toBeNull();
  });
});

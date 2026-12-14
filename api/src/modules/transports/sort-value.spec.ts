import { describe, expect, it } from 'vitest';
import { Country, TransportStatus } from '../../generated/prisma/enums.js';
import { isSortValue } from './sort-value.js';

describe('isSortValue', () => {
  it.each([
    { sort: 'driver_name', value: 'Carlos García' },
    { sort: 'status', value: TransportStatus.Start },
    { sort: 'country', value: Country.ES },
    { sort: 'scheduled_at', value: '2025-05-18T08:00:00.000Z' },
  ] as const)('accepts a value its sort holds: $sort', ({ sort, value }) => {
    expect(isSortValue(sort, value)).toBe(true);
  });

  it.each([
    { name: 'a status the enum lacks', sort: 'status', value: 'Done' },
    { name: 'a date without its time', sort: 'scheduled_at', value: '2025-05-18' },
    { name: 'a value of another sort', sort: 'scheduled_at', value: 'Carlos García' },
  ] as const)('refuses $name', ({ sort, value }) => {
    expect(isSortValue(sort, value)).toBe(false);
  });
});

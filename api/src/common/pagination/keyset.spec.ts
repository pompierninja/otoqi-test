import { describe, expect, it } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import { rowsAfter } from './keyset.js';

const STATUS_ORDER = ['Start', 'inGoing', 'Finish', 'atRisk'];
const TEXT_POSITION = { value: 'García', id: 'TRP-007' };
const ENUM_POSITION = { value: 'inGoing', id: 'TRP-007' };

describe('rowsAfter', () => {
  it('reads past a text value, or on it past the id, ascending', () => {
    expect(rowsAfter(TEXT_POSITION, 'driver_name', Prisma.SortOrder.asc)).toEqual({
      driver_name: { gte: 'García' },
      OR: [{ driver_name: { gt: 'García' } }, { id: { gt: 'TRP-007' } }],
    });
  });

  it('reads before them, descending', () => {
    expect(rowsAfter(TEXT_POSITION, 'driver_name', Prisma.SortOrder.desc)).toEqual({
      driver_name: { lte: 'García' },
      OR: [{ driver_name: { lt: 'García' } }, { id: { lt: 'TRP-007' } }],
    });
  });

  it("lists an enum's values from the position on, in its declared order", () => {
    expect(rowsAfter(ENUM_POSITION, 'status', Prisma.SortOrder.asc, STATUS_ORDER)).toEqual({
      status: { in: ['inGoing', 'Finish', 'atRisk'] },
      OR: [{ status: { in: ['Finish', 'atRisk'] } }, { id: { gt: 'TRP-007' } }],
    });
  });

  it("lists an enum's values from the position on, in reverse when descending", () => {
    expect(rowsAfter(ENUM_POSITION, 'status', Prisma.SortOrder.desc, STATUS_ORDER)).toEqual({
      status: { in: ['inGoing', 'Start'] },
      OR: [{ status: { in: ['Start'] } }, { id: { lt: 'TRP-007' } }],
    });
  });
});

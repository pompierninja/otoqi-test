import { describe, expect, it } from 'vitest';
import { SortOrder } from '../types/sortOrder';
import { TransportStatus } from '../types/transportStatus';
import { toSearchParams } from './toSearchParams';

const LIMIT = 50;
const WRITTEN = 'status=atRisk&order=desc&limit=50';

describe('toSearchParams', () => {
  it('writes the defined values in their order, numbers as text, and leaves the others out', () => {
    const params = toSearchParams({
      status: TransportStatus.AtRisk,
      country: undefined,
      order: SortOrder.Descending,
      limit: LIMIT,
      cursor: undefined,
    });

    expect(String(params)).toBe(WRITTEN);
  });
});

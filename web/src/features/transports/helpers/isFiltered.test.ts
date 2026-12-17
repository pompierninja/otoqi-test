import { describe, expect, it } from 'vitest';
import { Country } from '../types/country';
import { TransportStatus } from '../types/transportStatus';
import { isFiltered } from './isFiltered';

describe('isFiltered', () => {
  it('finds no filter when both are left at "All" and nothing is searched', () => {
    expect(isFiltered({})).toBe(false);
  });

  it.each([
    ['a search', { q: 'garcia' }],
    ['a status', { status: TransportStatus.AtRisk }],
    ['a country', { country: Country.FR }],
    ['both', { status: TransportStatus.AtRisk, country: Country.FR }],
  ])('finds a filter when %s is set', (_case, filters) => {
    expect(isFiltered(filters)).toBe(true);
  });
});

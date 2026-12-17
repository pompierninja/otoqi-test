import { describe, expect, it } from 'vitest';
import { DEFAULT_SORT } from '../transports.constants';
import { Country } from '../types/country';
import { SortOrder } from '../types/sortOrder';
import type { TransportListView } from '../types/transportListView';
import { TransportStatus } from '../types/transportStatus';
import { parseListView } from './parseListView';

const SHARED_VIEW: TransportListView = {
  filters: { q: 'garcia', status: TransportStatus.AtRisk, country: Country.FR },
  sort: { key: 'driver_name', order: SortOrder.Descending },
};
const SHARED_SEARCH = 'q=garcia&status=atRisk&country=FR&sort=driver_name&order=desc';
const DEFAULT_VIEW: TransportListView = { filters: {}, sort: DEFAULT_SORT };

describe('parseListView', () => {
  it('reads every value of a shared link', () => {
    expect(parseListView(new URLSearchParams(SHARED_SEARCH))).toEqual(SHARED_VIEW);
  });

  it('reads the plain list as no filter and the default sort', () => {
    expect(parseListView(new URLSearchParams())).toEqual(DEFAULT_VIEW);
  });

  it.each([
    ['a status in another case', 'status=atrisk'],
    ['an unknown country', 'country=UK'],
    ['a field that does not sort', 'sort=password'],
    ['an unknown order', 'order=up'],
    ['a search without a letter or digit', 'q=%25'],
    ['a blank search', 'q=%20%20'],
    ['empty values', 'q=&status=&country=&sort=&order='],
    ['an unknown parameter', 'cursor=abc'],
  ])('falls back to the defaults for %s', (_case, search) => {
    expect(parseListView(new URLSearchParams(search))).toEqual(DEFAULT_VIEW);
  });

  it('keeps the valid values beside an invalid one', () => {
    const search = 'status=atrisk&country=FR&sort=driver_name&order=up';

    expect(parseListView(new URLSearchParams(search))).toEqual({
      filters: { country: Country.FR },
      sort: { key: 'driver_name', order: DEFAULT_SORT.order },
    });
  });
});

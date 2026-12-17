import { describe, expect, it } from 'vitest';
import { DEFAULT_SORT } from '../transports.constants';
import { Country } from '../types/country';
import type { Sort } from '../types/sort';
import { SortOrder } from '../types/sortOrder';
import type { TransportListView } from '../types/transportListView';
import { TransportStatus } from '../types/transportStatus';
import { listViewSearch } from './listViewSearch';
import { parseListView } from './parseListView';

const SHARED_VIEW: TransportListView = {
  filters: { q: 'garcia', status: TransportStatus.AtRisk, country: Country.FR },
  sort: { key: 'driver_name', order: SortOrder.Descending },
};
const SHARED_SEARCH = 'q=garcia&status=atRisk&country=FR&sort=driver_name&order=desc';

describe('listViewSearch', () => {
  it('writes every value under the API names, in a fixed order', () => {
    expect(String(listViewSearch(SHARED_VIEW))).toBe(SHARED_SEARCH);
  });

  it('writes nothing for the plain list', () => {
    expect(String(listViewSearch({ filters: {}, sort: DEFAULT_SORT }))).toBe('');
  });

  it.each<[string, Sort, string]>([
    ['the default sort', DEFAULT_SORT, 'country=FR'],
    [
      'the default field',
      { key: DEFAULT_SORT.key, order: SortOrder.Descending },
      'country=FR&order=desc',
    ],
    [
      'the default order',
      { key: 'driver_name', order: DEFAULT_SORT.order },
      'country=FR&sort=driver_name',
    ],
  ])('leaves out %s', (_case, sort, search) => {
    expect(String(listViewSearch({ filters: { country: Country.FR }, sort }))).toBe(search);
  });

  it('is read back as the view it wrote', () => {
    expect(parseListView(listViewSearch(SHARED_VIEW))).toEqual(SHARED_VIEW);
  });
});

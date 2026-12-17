import { useSearchParams } from 'react-router';
import { listViewSearch } from '../helpers/listViewSearch';
import { parseListView } from '../helpers/parseListView';
import type { Sort } from '../types/sort';
import type { TransportFilters } from '../types/transportFilters';

export function useTransportsSearch() {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = parseListView(searchParams);
  return {
    ...view,
    // The view as its canonical URL parameters: one key per view, however its address was typed.
    viewKey: String(listViewSearch(view)),
    setFilters: (filters: TransportFilters) =>
      setSearchParams(listViewSearch({ ...view, filters })),
    setSearch: (q: string | undefined) => {
      if (q === view.filters.q) {
        return;
      }
      setSearchParams(listViewSearch({ ...view, filters: { ...view.filters, q } }), {
        // Typing refines the search in force: Back leaves it in one step, never letter by letter.
        replace: view.filters.q !== undefined,
      });
    },
    setSort: (sort: Sort) => setSearchParams(listViewSearch({ ...view, sort })),
  };
}

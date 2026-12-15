import { useState } from 'react';
import type { CursorStack } from '../types/cursorStack';
import type { VisitedPages } from '../types/visitedPages';

const FIRST_PAGE: readonly string[] = [];

/** The cursors of the pages visited, so Previous works: a keyset cursor only leads forward. */
export function useCursorStack(view: string): CursorStack {
  const [visited, setVisited] = useState<VisitedPages>({ view, cursors: FIRST_PAGE });
  // Any new view, Back included, starts at its first page and never reads another view's cursor.
  if (visited.view !== view) {
    setVisited({ view, cursors: FIRST_PAGE });
  }
  const cursors = visited.view === view ? visited.cursors : FIRST_PAGE;
  return {
    cursor: cursors.at(-1),
    pageIndex: cursors.length,
    goToNext: (cursor) => setVisited({ view, cursors: [...cursors, cursor] }),
    goToPrevious: () => setVisited({ view, cursors: cursors.slice(0, -1) }),
  };
}

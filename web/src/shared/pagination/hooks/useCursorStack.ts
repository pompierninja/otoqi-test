import { useState } from 'react';
import type { CursorStack } from '../types/cursorStack';

/** The cursors of the pages visited, so Previous works: a keyset cursor only leads forward. */
export function useCursorStack(): CursorStack {
  const [cursors, setCursors] = useState<readonly string[]>([]);
  return {
    cursor: cursors.at(-1),
    pageIndex: cursors.length,
    goToNext: (cursor) => setCursors((visited) => [...visited, cursor]),
    goToPrevious: () => setCursors((visited) => visited.slice(0, -1)),
    goToFirst: () => setCursors([]),
  };
}

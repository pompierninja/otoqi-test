import type { AriaAttributes } from 'react';
import type { Sort } from './types/sort';
import { SortOrder } from './types/sortOrder';
import { Tone } from './types/tone';
import type { TransportQuery } from './types/transportQuery';
import { TransportStatus } from './types/transportStatus';

// en-GB names a European zone by its abbreviation (CEST), where en-US writes GMT+2.
export const APP_LOCALE = 'en-GB';
const MS_PER_SECOND = 1000;
// Said on the page, so it is counted in seconds once.
export const REFETCH_INTERVAL_SECONDS = 30;
export const REFETCH_INTERVAL_MS = REFETCH_INTERVAL_SECONDS * MS_PER_SECOND;

export const TRANSPORTS_PATH = '/transports';
export const PAGE_SIZE = 50;
export const CURSOR_PARAM = 'cursor' satisfies keyof TransportQuery;
export const TOTAL_COUNT_HEADER = 'X-Total-Count';
export const INVALID_TOTAL_COUNT_MESSAGE = `No valid ${TOTAL_COUNT_HEADER} header`;
export const LINK_HEADER = 'Link';

// The API's own default, so the first page is the one it would serve unasked.
export const DEFAULT_SORT: Sort = { key: 'scheduled_at', order: SortOrder.Ascending };

export const ARIA_SORT: Record<SortOrder, AriaAttributes['aria-sort']> = {
  [SortOrder.Ascending]: 'ascending',
  [SortOrder.Descending]: 'descending',
};

export const TRANSPORT_STATUSES = Object.values(TransportStatus);

export const STATUS_TONE: Record<TransportStatus, Tone> = {
  [TransportStatus.Start]: Tone.Neutral,
  [TransportStatus.InGoing]: Tone.Info,
  [TransportStatus.Finish]: Tone.Success,
  [TransportStatus.AtRisk]: Tone.Danger,
};

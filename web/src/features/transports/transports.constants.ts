import type { AriaAttributes } from 'react';
import { Country } from './types/country';
import type { Sort } from './types/sort';
import type { SortKey } from './types/sortKey';
import { SortOrder } from './types/sortOrder';
import { Tone } from './types/tone';
import type { TransportFilters } from './types/transportFilters';
import { TransportStatus } from './types/transportStatus';

// en-GB names a European zone by its abbreviation (CEST), where en-US writes GMT+2.
export const APP_LOCALE = 'en-GB';
const MS_PER_SECOND = 1000;
// Said on the page, so it is counted in seconds once.
export const REFETCH_INTERVAL_SECONDS = 30;
export const REFETCH_INTERVAL_MS = REFETCH_INTERVAL_SECONDS * MS_PER_SECOND;

export const TRANSPORTS_PATH = '/transports';

// The API's own default, so the first page is the one it would serve unasked.
export const DEFAULT_SORT: Sort = { key: 'scheduled_at', order: SortOrder.Ascending };

export const SORT_KEYS: readonly SortKey[] = [
  'id',
  'vehicle_plate',
  'from_location',
  'to_location',
  'driver_name',
  'status',
  'scheduled_at',
  'country',
];

export const SORT_ORDERS = Object.values(SortOrder);

export const ARIA_SORT: Record<SortOrder, AriaAttributes['aria-sort']> = {
  [SortOrder.Ascending]: 'ascending',
  [SortOrder.Descending]: 'descending',
};

export const TRANSPORT_STATUSES = Object.values(TransportStatus);

export const AT_RISK_FILTERS: TransportFilters = { status: TransportStatus.AtRisk };

export const COUNTRIES = Object.values(Country);

// The API's rule for q (D1): the URL never holds a search it would answer with a 400.
export const SEARCH_MAX_LENGTH = 64;
export const SEARCHABLE = /[\p{L}\p{N}]/u;

export const STATUS_TONE: Record<TransportStatus, Tone> = {
  [TransportStatus.Start]: Tone.Neutral,
  [TransportStatus.InGoing]: Tone.Info,
  [TransportStatus.Finish]: Tone.Success,
  [TransportStatus.AtRisk]: Tone.Danger,
};

import type { SortKey } from './types/sortKey';
import { TransportStatus } from './types/transportStatus';

export const TRANSPORTS_COPY = {
  title: 'Transports',
  description: (seconds: number) =>
    `Refreshed every ${seconds} seconds. Times are in your time zone.`,
  search: 'Search',
  searchPlaceholder: 'ID, plate, driver or place',
  matches: (count: number) => {
    if (count === 0) {
      return 'No transports match.';
    }
    return count === 1 ? '1 transport matches.' : `${count} transports match.`;
  },
  statusFilter: 'Status',
  countryFilter: 'Country',
  all: 'All',
  reset: 'Reset',
  resetFilters: 'Reset filters',
  loading: 'Loading transports…',
  empty: 'No transports yet.',
  noMatch: 'No transports match these filters.',
  emptiedPage: 'No transports left on this page.',
  loadError: 'The transports could not be loaded.',
  inTotal: 'in total',
  countsError: 'The counts could not be loaded.',
  retry: 'Retry',
  retrying: 'Retrying…',
  statusOf: (id: string) => `Status of ${id}`,
  statusSaved: (id: string, status: string) => `${id} is now ${status}.`,
} as const;

export const COLUMN_LABEL: Record<SortKey, string> = {
  id: 'Transport ID',
  vehicle_plate: 'Vehicle plate',
  from_location: 'Departure',
  to_location: 'Destination',
  driver_name: 'Driver',
  status: 'Status',
  scheduled_at: 'Scheduled',
  country: 'Country',
};

export const STATUS_LABEL: Record<TransportStatus, string> = {
  [TransportStatus.Start]: 'Start',
  [TransportStatus.InGoing]: 'In going',
  [TransportStatus.Finish]: 'Finish',
  [TransportStatus.AtRisk]: 'At risk',
};

export const STATUS_UPDATE_ERRORS = {
  forbidden: 'Only an admin can change a status.',
  notFound: 'This transport no longer exists.',
  generic: 'The status was not saved. Please try again.',
} as const;

import { InvalidTotalCountError } from '../api/invalidTotalCountError';
import { TOTAL_COUNT_HEADER } from '../transports.constants';

const NON_NEGATIVE_INTEGER = /^\d+$/;

// Read as zero, a missing total would show "no transports" over rows the API did send.
export function totalCount(headers: Headers): number {
  const header = headers.get(TOTAL_COUNT_HEADER);
  if (header === null || !NON_NEGATIVE_INTEGER.test(header)) {
    throw new InvalidTotalCountError(header);
  }
  return Number(header);
}

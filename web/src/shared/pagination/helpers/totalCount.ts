import { TOTAL_COUNT_HEADER } from '../pagination.constants';

const NON_NEGATIVE_INTEGER = /^\d+$/;

/** The X-Total-Count header; throws when missing, as zero would count none of the rows sent. */
export function totalCount(headers: Headers): number {
  const header = headers.get(TOTAL_COUNT_HEADER);
  if (header === null || !NON_NEGATIVE_INTEGER.test(header)) {
    throw new Error(`Invalid ${TOTAL_COUNT_HEADER} header: ${String(header)}`);
  }
  return Number(header);
}

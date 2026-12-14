import { INVALID_TOTAL_COUNT_MESSAGE } from '../transports.constants';

// A list without its total, as a proxy that drops the header would serve it.
export class InvalidTotalCountError extends Error {
  constructor(header: string | null) {
    super(`${INVALID_TOTAL_COUNT_MESSAGE}: ${String(header)}`);
  }
}

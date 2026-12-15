import type { ApiResponse } from '../../types/apiResponse';
import { LINK_HEADER } from '../pagination.constants';
import type { Page } from '../types/page';
import { nextCursor } from './nextCursor';
import { totalCount } from './totalCount';

/** A list response as a page: its rows, its X-Total-Count and its Link header's cursor. */
export function readPage<T>({ body, headers }: ApiResponse<T[]>): Page<T> {
  return {
    items: body,
    total: totalCount(headers),
    nextCursor: nextCursor(headers.get(LINK_HEADER)),
  };
}

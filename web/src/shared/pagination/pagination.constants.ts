import type { PageQuery } from './types/pageQuery';

export const PAGE_SIZE = 50;
export const MIN_PAGE_SIZE = 1;
export const CURSOR_PARAM = 'cursor' satisfies keyof PageQuery;
export const TOTAL_COUNT_HEADER = 'X-Total-Count';
export const LINK_HEADER = 'Link';

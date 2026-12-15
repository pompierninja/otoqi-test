import type { Request, Response } from 'express';
import { nextLink } from './next-link.js';
import { formatCursor } from './page-cursor.js';
import { LINK_HEADER, TOTAL_COUNT_HEADER } from './pagination.constants.js';
import type { Page } from './types/page.js';

/** Writes a page's total and next link as headers, so the body stays the page's bare array. */
export function setPageHeaders<Item extends { id: string }>(
  response: Response,
  request: Request,
  { items, total, hasNext }: Page<Item>,
  sort: keyof Item,
): void {
  response.setHeader(TOTAL_COUNT_HEADER, total);
  if (hasNext) {
    const cursor = formatCursor(items[items.length - 1], sort);
    response.setHeader(LINK_HEADER, nextLink(request.originalUrl, cursor));
  }
}

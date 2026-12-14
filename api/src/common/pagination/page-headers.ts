import type { Request, Response } from 'express';
import { nextLink } from './next-link.js';
import { formatCursor } from './page-cursor.js';
import { LINK_HEADER, TOTAL_COUNT_HEADER } from './pagination.constants.js';
import type { Page } from './types/page.js';

// The body stays the page's bare array: its total and its next page travel in headers.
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

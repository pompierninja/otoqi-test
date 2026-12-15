import { Prisma } from '../../generated/prisma/client.js';
import type { PagePosition } from './types/page-position.js';

/** Keyset where clause: the rows past a position's sort value, or on it and past its id. */
export function rowsAfter(
  { value, id }: PagePosition,
  sort: string,
  order: Prisma.SortOrder,
  enumOrder?: readonly string[],
) {
  const bound = boundsOf(value, order, enumOrder);
  return {
    // Repeats part of the OR, but this bound alone is what Postgres starts an index scan from.
    [sort]: bound.from,
    OR: [{ [sort]: bound.past }, { id: boundsOf(id, order).past }],
  };
}

/** Inclusive and strict bounds; as Prisma tests enums by equality, an enum's bounds list values. */
function boundsOf(value: string, order: Prisma.SortOrder, enumOrder?: readonly string[]) {
  if (enumOrder !== undefined) {
    const inOrder = order === Prisma.SortOrder.asc ? enumOrder : enumOrder.toReversed();
    const index = inOrder.indexOf(value);
    return { from: { in: inOrder.slice(index) }, past: { in: inOrder.slice(index + 1) } };
  }
  return order === Prisma.SortOrder.asc
    ? { from: { gte: value }, past: { gt: value } }
    : { from: { lte: value }, past: { lt: value } };
}

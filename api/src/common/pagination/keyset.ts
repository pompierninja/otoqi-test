import { Prisma } from '../../generated/prisma/client.js';
import type { PagePosition } from './types/page-position.js';

// The rows after a position, in the order of its sort then its id: past its value, or on it with
// an id past its id. The bound on the value alone repeats part of the OR, but it is the condition
// Postgres starts an index scan from. A list plugs it into its own where clause, with the declared
// order of its sorted field's values when that field is an enum.
export function rowsAfter(
  { value, id }: PagePosition,
  sort: string,
  order: Prisma.SortOrder,
  enumOrder?: readonly string[],
) {
  const bound = boundsOf(value, order, enumOrder);
  return {
    [sort]: bound.from,
    OR: [{ [sort]: bound.past }, { id: boundsOf(id, order).past }],
  };
}

// Prisma compares an enum by equality only, so an enum's bounds list its values on each side.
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

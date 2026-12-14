import { Injectable } from '@nestjs/common';
import { isRecordNotFound } from '../../database/prisma-errors.js';
import { PrismaService } from '../../database/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { TransportStatus } from '../../generated/prisma/enums.js';
import type { TransportResponse } from './dto/transport.response.js';
import { ENUM_ORDERS, TRANSPORT_SELECT } from './transports.constants.js';
import type { PagePosition } from './types/page-position.js';
import type { TransportField } from './types/transport-field.js';
import type { TransportPage } from './types/transport-page.js';
import type { TransportPageQuery } from './types/transport-page-query.js';

@Injectable()
export class TransportsService {
  constructor(private readonly prisma: PrismaService) {}

  async list({
    status,
    country,
    sort,
    order,
    limit,
    after,
  }: TransportPageQuery): Promise<TransportPage> {
    const filters = { status, country };
    const [total, rows] = await this.prisma.$transaction(
      [
        this.prisma.transport.count({ where: filters }),
        this.prisma.transport.findMany({
          where: after === undefined ? filters : { AND: [filters, rowsAfter(after, sort, order)] },
          select: TRANSPORT_SELECT,
          orderBy: [{ [sort]: order }, { id: order }],
          // One row past the page tells whether another page follows.
          take: limit + 1,
        }),
      ],
      // One snapshot for both reads, so the total counts the rows the page is drawn from.
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
    return { transports: rows.slice(0, limit), total, hasNext: rows.length > limit };
  }

  async updateStatus(id: string, status: TransportStatus): Promise<TransportResponse | null> {
    try {
      return await this.prisma.transport.update({
        where: { id },
        data: { status },
        select: TRANSPORT_SELECT,
      });
    } catch (error) {
      if (isRecordNotFound(error)) {
        return null;
      }
      throw error;
    }
  }
}

// Past the position's value, or on it with an id past its id. The bound on the value alone repeats
// part of the OR, but it is the condition Postgres starts an index scan from.
function rowsAfter(
  { value, id }: PagePosition,
  sort: TransportField,
  order: Prisma.SortOrder,
): Prisma.TransportWhereInput {
  const bound = boundsOf(sort, value, order);
  return {
    [sort]: bound.from,
    OR: [{ [sort]: bound.past }, { id: boundsOf('id', id, order).past }],
  };
}

// Prisma compares an enum by equality only, so an enum's bounds list its values on each side.
function boundsOf(field: TransportField, value: string, order: Prisma.SortOrder) {
  const enumValues = ENUM_ORDERS[field];
  if (enumValues !== undefined) {
    const inOrder = order === Prisma.SortOrder.asc ? enumValues : enumValues.toReversed();
    const index = inOrder.indexOf(value);
    return { from: { in: inOrder.slice(index) }, past: { in: inOrder.slice(index + 1) } };
  }
  return order === Prisma.SortOrder.asc
    ? { from: { gte: value }, past: { gt: value } }
    : { from: { lte: value }, past: { lt: value } };
}

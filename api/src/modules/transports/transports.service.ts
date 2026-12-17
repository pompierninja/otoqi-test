import { Injectable } from '@nestjs/common';
import { rowsAfter } from '../../common/pagination/keyset.js';
import type { Page } from '../../common/pagination/types/page.js';
import { PrismaService } from '../../database/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { TransportStatus } from '../../generated/prisma/enums.js';
import type { TransportResponse } from './dto/transport.response.js';
import { searchKeys } from './search-key.js';
import { ENUM_ORDERS, TRANSPORT_SELECT } from './transports.constants.js';
import type { TransportPageQuery } from './types/transport-page-query.js';

@Injectable()
export class TransportsService {
  constructor(private readonly prisma: PrismaService) {}

  async list({
    q,
    status,
    country,
    sort,
    order,
    limit,
    after,
  }: TransportPageQuery): Promise<Page<TransportResponse>> {
    const filters = {
      status,
      country,
      AND:
        q === undefined
          ? undefined
          : searchKeys(q).map((key) => ({ search_text: { contains: key } })),
    };
    const [total, rows] = await this.prisma.$transaction(
      [
        this.prisma.transport.count({ where: filters }),
        this.prisma.transport.findMany({
          where:
            after === undefined
              ? filters
              : { AND: [filters, rowsAfter(after, sort, order, ENUM_ORDERS[sort])] },
          select: TRANSPORT_SELECT,
          orderBy: [{ [sort]: order }, { id: order }],
          // One row past the page tells whether another page follows.
          take: limit + 1,
        }),
      ],
      // One snapshot for both reads, so the total counts the rows the page is drawn from.
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
    return { items: rows.slice(0, limit), total, hasNext: rows.length > limit };
  }

  async updateStatus(id: string, status: TransportStatus): Promise<TransportResponse | null> {
    const [transport] = await this.prisma.transport.updateManyAndReturn({
      where: { id },
      data: { status },
      select: TRANSPORT_SELECT,
    });
    return transport ?? null;
  }
}

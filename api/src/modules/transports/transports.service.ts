import { Injectable } from '@nestjs/common';
import { isRecordNotFound } from '../../database/prisma-errors.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { Prisma, Transport } from '../../generated/prisma/client.js';
import type { TransportStatus } from '../../generated/prisma/enums.js';
import type { TransportFilters } from './types/transport-filters.js';

// The dataset's eight fields, named one by one: a column added later stays out of every response.
const TRANSPORT_SELECT = {
  id: true,
  vehicle_plate: true,
  from_location: true,
  to_location: true,
  driver_name: true,
  status: true,
  scheduled_at: true,
  country: true,
} satisfies Prisma.TransportSelect;

@Injectable()
export class TransportsService {
  constructor(private readonly prisma: PrismaService) {}

  list({ status, country }: TransportFilters): Promise<Transport[]> {
    return this.prisma.transport.findMany({
      where: { status, country },
      select: TRANSPORT_SELECT,
      orderBy: [{ scheduled_at: 'asc' }, { id: 'asc' }],
    });
  }

  async updateStatus(id: string, status: TransportStatus): Promise<Transport | null> {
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

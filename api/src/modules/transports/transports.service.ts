import { Injectable } from '@nestjs/common';
import { isRecordNotFound } from '../../database/prisma-errors.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { TransportStatus } from '../../generated/prisma/enums.js';
import type { TransportResponse } from './dto/transport.response.js';
import type { TransportFilters } from './types/transport-filters.js';

// The response's fields, named one by one: a column added later stays out of every response.
const TRANSPORT_SELECT = {
  id: true,
  vehicle_plate: true,
  from_location: true,
  to_location: true,
  driver_name: true,
  status: true,
  scheduled_at: true,
  country: true,
} satisfies Record<keyof TransportResponse, true>;

@Injectable()
export class TransportsService {
  constructor(private readonly prisma: PrismaService) {}

  list({ status, country }: TransportFilters): Promise<TransportResponse[]> {
    return this.prisma.transport.findMany({
      where: { status, country },
      select: TRANSPORT_SELECT,
      orderBy: [{ scheduled_at: 'asc' }, { id: 'asc' }],
    });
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

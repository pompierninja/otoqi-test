import { Body, Controller, Get, NotFoundException, Param, Patch, Query } from '@nestjs/common';
import { ERROR_MESSAGES } from '../../common/errors/error-messages.js';
import type { Transport } from '../../generated/prisma/client.js';
import { RequirePermission } from '../authorization/decorators/require-permission.decorator.js';
import { Permission } from '../authorization/permission.enum.js';
import { ListTransportsQuery } from './dto/list-transports.query.js';
import { UpdateTransportStatusDto } from './dto/update-transport-status.dto.js';
import { TRANSPORTS_ROUTE } from './transports.constants.js';
import { TransportsService } from './transports.service.js';

const ID_PARAM = 'id';

@Controller(TRANSPORTS_ROUTE)
export class TransportsController {
  constructor(private readonly transports: TransportsService) {}

  @RequirePermission(Permission.TransportsRead)
  @Get()
  list(@Query() filters: ListTransportsQuery): Promise<Transport[]> {
    return this.transports.list(filters);
  }

  @RequirePermission(Permission.TransportsUpdateStatus)
  @Patch(`:${ID_PARAM}`)
  async updateStatus(
    @Param(ID_PARAM) id: string,
    @Body() { status }: UpdateTransportStatusDto,
  ): Promise<Transport> {
    const transport = await this.transports.updateStatus(id, status);
    if (!transport) {
      throw new NotFoundException(ERROR_MESSAGES.transportNotFound);
    }
    return transport;
  }
}

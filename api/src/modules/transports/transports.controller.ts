import { Controller, Get, Query } from '@nestjs/common';
import type { Transport } from '../../generated/prisma/client.js';
import { RequirePermission } from '../authorization/decorators/require-permission.decorator.js';
import { Permission } from '../authorization/permission.enum.js';
import { ListTransportsQuery } from './dto/list-transports.query.js';
import { TRANSPORTS_ROUTE } from './transports.constants.js';
import { TransportsService } from './transports.service.js';

@Controller(TRANSPORTS_ROUTE)
export class TransportsController {
  constructor(private readonly transports: TransportsService) {}

  @RequirePermission(Permission.TransportsRead)
  @Get()
  list(@Query() filters: ListTransportsQuery): Promise<Transport[]> {
    return this.transports.list(filters);
  }
}

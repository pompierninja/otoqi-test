import { Body, Controller, Get, NotFoundException, Param, Patch, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ERROR_MESSAGES } from '../../common/errors/error-messages.js';
import { ErrorResponse } from '../../common/errors/error.response.js';
import { RequirePermission } from '../authorization/decorators/require-permission.decorator.js';
import { Permission } from '../authorization/permission.enum.js';
import { rolesGranting } from '../authorization/role-permissions.js';
import { ListTransportsQuery } from './dto/list-transports.query.js';
import { TransportResponse } from './dto/transport.response.js';
import { UpdateTransportStatusDto } from './dto/update-transport-status.dto.js';
import { TRANSPORT_ID_PARAM, TRANSPORTS_ROUTE } from './transports.constants.js';
import { TransportsService } from './transports.service.js';

@ApiTags(TRANSPORTS_ROUTE)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ErrorResponse, description: ERROR_MESSAGES.unauthorized })
@Controller(TRANSPORTS_ROUTE)
export class TransportsController {
  constructor(private readonly transports: TransportsService) {}

  @RequirePermission(Permission.TransportsRead)
  @Get()
  @ApiOperation({ summary: 'List the transports, optionally filtered by status and country' })
  @ApiOkResponse({
    type: TransportResponse,
    isArray: true,
    description: 'The transports, ordered by scheduled_at then id',
  })
  @ApiBadRequestResponse({
    type: ErrorResponse,
    description: 'An unknown parameter or filter value',
  })
  @ApiForbiddenResponse({
    type: ErrorResponse,
    description: ERROR_MESSAGES.forbidden(rolesGranting(Permission.TransportsRead)),
  })
  list(@Query() filters: ListTransportsQuery): Promise<TransportResponse[]> {
    return this.transports.list(filters);
  }

  @RequirePermission(Permission.TransportsUpdateStatus)
  @Patch(`:${TRANSPORT_ID_PARAM}`)
  @ApiOperation({ summary: "Change a transport's status" })
  @ApiOkResponse({ type: TransportResponse, description: 'The transport, with its new status' })
  @ApiBadRequestResponse({
    type: ErrorResponse,
    description: 'An invalid or missing status, or another field',
  })
  @ApiForbiddenResponse({
    type: ErrorResponse,
    description: ERROR_MESSAGES.forbidden(rolesGranting(Permission.TransportsUpdateStatus)),
  })
  @ApiNotFoundResponse({ type: ErrorResponse, description: ERROR_MESSAGES.transportNotFound })
  async updateStatus(
    @Param(TRANSPORT_ID_PARAM) id: string,
    @Body() { status }: UpdateTransportStatusDto,
  ): Promise<TransportResponse> {
    const transport = await this.transports.updateStatus(id, status);
    if (!transport) {
      throw new NotFoundException(ERROR_MESSAGES.transportNotFound);
    }
    return transport;
  }
}

import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Query,
  Req,
  Res,
} from '@nestjs/common';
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
import type { Request, Response } from 'express';
import { ERROR_MESSAGES } from '../../common/errors/error-messages.js';
import { ErrorResponse } from '../../common/errors/error.response.js';
import { parseCursor } from '../../common/pagination/page-cursor.js';
import { setPageHeaders } from '../../common/pagination/page-headers.js';
import { LINK_HEADER, TOTAL_COUNT_HEADER } from '../../common/pagination/pagination.constants.js';
import type { PagePosition } from '../../common/pagination/types/page-position.js';
import { RequirePermission } from '../authorization/decorators/require-permission.decorator.js';
import { Permission } from '../authorization/permission.enum.js';
import { rolesGranting } from '../authorization/role-permissions.js';
import { ListTransportsQuery } from './dto/list-transports.query.js';
import { TransportResponse } from './dto/transport.response.js';
import { UpdateTransportStatusDto } from './dto/update-transport-status.dto.js';
import { isSortValue } from './sort-value.js';
import { TRANSPORT_ID_PARAM, TRANSPORTS_ROUTE } from './transports.constants.js';
import { TransportsService } from './transports.service.js';
import type { TransportField } from './types/transport-field.js';

@ApiTags(TRANSPORTS_ROUTE)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ErrorResponse, description: ERROR_MESSAGES.unauthorized })
@Controller(TRANSPORTS_ROUTE)
export class TransportsController {
  constructor(private readonly transports: TransportsService) {}

  @RequirePermission(Permission.TransportsRead)
  @Get()
  @ApiOperation({ summary: 'List one page of transports, filtered and sorted' })
  @ApiOkResponse({
    type: TransportResponse,
    isArray: true,
    description: 'The page, in the requested order, then by id',
    headers: {
      [TOTAL_COUNT_HEADER]: {
        description: 'How many transports match the filters, on every page',
        schema: { type: 'integer' },
      },
      [LINK_HEADER]: {
        description: 'The next page, `<url>; rel="next"`; absent on the last page',
        schema: { type: 'string' },
      },
    },
  })
  @ApiBadRequestResponse({
    type: ErrorResponse,
    description: `An unknown parameter, a value out of range, or "${ERROR_MESSAGES.invalidCursor}"`,
  })
  @ApiForbiddenResponse({
    type: ErrorResponse,
    description: ERROR_MESSAGES.forbidden(rolesGranting(Permission.TransportsRead)),
  })
  async list(
    @Query() { cursor, ...query }: ListTransportsQuery,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<TransportResponse[]> {
    const page = await this.transports.list({ ...query, after: afterCursor(cursor, query.sort) });
    setPageHeaders(response, request, page, query.sort);
    return page.items;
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

/** The position a cursor names, or none without a cursor; one the sort cannot hold is a 400. */
function afterCursor(cursor: string | undefined, sort: TransportField): PagePosition | undefined {
  if (cursor === undefined) {
    return undefined;
  }
  const position = parseCursor(cursor, (value) => isSortValue(sort, value));
  if (position === null) {
    throw new BadRequestException(ERROR_MESSAGES.invalidCursor);
  }
  return position;
}

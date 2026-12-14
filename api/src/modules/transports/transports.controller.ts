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
import { RequirePermission } from '../authorization/decorators/require-permission.decorator.js';
import { Permission } from '../authorization/permission.enum.js';
import { rolesGranting } from '../authorization/role-permissions.js';
import { ListTransportsQuery } from './dto/list-transports.query.js';
import { TransportResponse } from './dto/transport.response.js';
import { UpdateTransportStatusDto } from './dto/update-transport-status.dto.js';
import { formatCursor, parseCursor } from './page-cursor.js';
import {
  LINK_HEADER,
  TOTAL_COUNT_HEADER,
  TRANSPORT_ID_PARAM,
  TRANSPORTS_ROUTE,
} from './transports.constants.js';
import { TransportsService } from './transports.service.js';

const CURSOR_PARAM = 'cursor' satisfies keyof ListTransportsQuery;
// RFC 8288's registered relation for the page that follows.
const NEXT_RELATION = 'next';
// URL parses absolute URLs only: this origin is added to read the request's path, then dropped.
const PLACEHOLDER_ORIGIN = 'http://placeholder.invalid';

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
    const after = cursor === undefined ? undefined : parseCursor(cursor, query.sort);
    if (after === null) {
      throw new BadRequestException(ERROR_MESSAGES.invalidCursor);
    }
    const { transports, total, hasNext } = await this.transports.list({ ...query, after });
    response.setHeader(TOTAL_COUNT_HEADER, total);
    if (hasNext) {
      const next = formatCursor(transports[transports.length - 1], query.sort);
      response.setHeader(LINK_HEADER, nextLink(request.originalUrl, next));
    }
    return transports;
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

// This request again with the next cursor. Only its path and query are kept, never a host, which
// the client controls: the reference is root-relative, as RFC 8288 allows.
function nextLink(requestUrl: string, cursor: string): string {
  const url = new URL(requestUrl, PLACEHOLDER_ORIGIN);
  url.searchParams.set(CURSOR_PARAM, cursor);
  return `<${url.pathname}${url.search}>; rel="${NEXT_RELATION}"`;
}

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Prisma } from '../../../generated/prisma/client.js';
import { Country, TransportStatus } from '../../../generated/prisma/enums.js';
import {
  DEFAULT_PAGE_SIZE,
  DEFAULT_SORT,
  MAX_PAGE_SIZE,
  MIN_PAGE_SIZE,
  SORT_FIELDS,
} from '../transports.constants.js';
import type { TransportField } from '../types/transport-field.js';

export class ListTransportsQuery {
  @ApiPropertyOptional({ enum: TransportStatus })
  @IsOptional()
  @IsEnum(TransportStatus)
  status?: TransportStatus;

  @ApiPropertyOptional({ enum: Country })
  @IsOptional()
  @IsEnum(Country)
  country?: Country;

  @ApiPropertyOptional({ enum: SORT_FIELDS, default: DEFAULT_SORT })
  @IsIn(SORT_FIELDS)
  sort: TransportField = DEFAULT_SORT;

  @ApiPropertyOptional({ enum: Prisma.SortOrder, default: Prisma.SortOrder.asc })
  @IsEnum(Prisma.SortOrder)
  order: Prisma.SortOrder = Prisma.SortOrder.asc;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: MIN_PAGE_SIZE,
    maximum: MAX_PAGE_SIZE,
    default: DEFAULT_PAGE_SIZE,
  })
  @Type(() => Number)
  @IsInt()
  @Min(MIN_PAGE_SIZE)
  @Max(MAX_PAGE_SIZE)
  limit: number = DEFAULT_PAGE_SIZE;

  @ApiPropertyOptional({ description: "The next page's position, from the Link header; opaque" })
  @IsOptional()
  @IsString()
  cursor?: string;
}

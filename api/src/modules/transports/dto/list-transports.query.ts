import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional } from 'class-validator';
import { PageQuery } from '../../../common/pagination/dto/page.query.js';
import { Country, TransportStatus } from '../../../generated/prisma/enums.js';
import { DEFAULT_SORT, SORT_FIELDS } from '../transports.constants.js';
import type { TransportField } from '../types/transport-field.js';

export class ListTransportsQuery extends PageQuery {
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
}

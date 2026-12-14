import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { Country, TransportStatus } from '../../../generated/prisma/enums.js';

export class ListTransportsQuery {
  @ApiPropertyOptional({ enum: TransportStatus })
  @IsOptional()
  @IsEnum(TransportStatus)
  status?: TransportStatus;

  @ApiPropertyOptional({ enum: Country })
  @IsOptional()
  @IsEnum(Country)
  country?: Country;
}

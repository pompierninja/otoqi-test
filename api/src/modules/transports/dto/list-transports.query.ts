import { IsEnum, IsOptional } from 'class-validator';
import { Country, TransportStatus } from '../../../generated/prisma/enums.js';

export class ListTransportsQuery {
  @IsOptional()
  @IsEnum(TransportStatus)
  status?: TransportStatus;

  @IsOptional()
  @IsEnum(Country)
  country?: Country;
}

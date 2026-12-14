import { IsEnum } from 'class-validator';
import { TransportStatus } from '../../../generated/prisma/enums.js';

export class UpdateTransportStatusDto {
  @IsEnum(TransportStatus)
  status: TransportStatus;
}

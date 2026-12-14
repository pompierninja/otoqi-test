import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { TransportStatus } from '../../../generated/prisma/enums.js';

export class UpdateTransportStatusDto {
  @ApiProperty({ enum: TransportStatus })
  @IsEnum(TransportStatus)
  status: TransportStatus;
}

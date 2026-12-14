import { ApiProperty } from '@nestjs/swagger';
import { Country, TransportStatus } from '../../../generated/prisma/enums.js';

export class TransportResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  vehicle_plate: string;

  @ApiProperty()
  from_location: string;

  @ApiProperty()
  to_location: string;

  @ApiProperty()
  driver_name: string;

  @ApiProperty({ enum: TransportStatus })
  status: TransportStatus;

  @ApiProperty()
  scheduled_at: Date;

  @ApiProperty({ enum: Country })
  country: Country;
}

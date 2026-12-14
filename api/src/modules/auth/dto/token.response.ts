import { ApiProperty } from '@nestjs/swagger';
import { Role } from '../../../generated/prisma/enums.js';
import { Permission } from '../../authorization/permission.enum.js';
import { permissionsOf } from '../../authorization/role-permissions.js';
import { ACCESS_TOKEN_TTL_SECONDS } from '../auth.constants.js';

export class TokenResponse {
  @ApiProperty({ description: 'The access token, to send as `Authorization: Bearer <token>`' })
  token: string;

  @ApiProperty({ enum: Role, example: Role.admin })
  role: Role;

  @ApiProperty({
    description: 'Seconds until the access token expires',
    example: ACCESS_TOKEN_TTL_SECONDS,
  })
  expires_in: number;

  @ApiProperty({ enum: Permission, isArray: true, example: permissionsOf(Role.admin) })
  permissions: readonly Permission[];
}

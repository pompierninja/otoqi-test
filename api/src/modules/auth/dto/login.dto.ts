import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { DEMO_ADMIN } from '../../../database/demo-users.js';
import { PASSWORD_MAX_LENGTH } from '../auth.constants.js';
import { normalizeEmail } from '../email.js';

export class LoginDto {
  @ApiProperty({ example: DEMO_ADMIN.email })
  // Strings only: any other type reaches IsEmail unchanged and gets a 400.
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeEmail(value) : value,
  )
  @IsEmail()
  email: string;

  @ApiProperty({ example: DEMO_ADMIN.password })
  @IsString()
  @IsNotEmpty()
  @MaxLength(PASSWORD_MAX_LENGTH)
  password: string;
}

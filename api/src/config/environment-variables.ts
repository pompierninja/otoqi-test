import { Transform } from 'class-transformer';
import { IsBase64, IsInt, IsNotEmpty, IsString, ValidateBy } from 'class-validator';
import { DEFAULT_DATABASE_PORT } from '../database/database.constants.js';
import { DEFAULT_PORT, JWT_SECRET_MIN_BYTES } from './config.constants.js';

const ToNumber = () => Transform(({ value }) => Number(value));

export class EnvironmentVariables {
  @IsString()
  @IsNotEmpty()
  DATABASE_HOST: string;

  @ToNumber()
  @IsInt()
  DATABASE_PORT: number = DEFAULT_DATABASE_PORT;

  @IsString()
  @IsNotEmpty()
  DATABASE_USER: string;

  @IsString()
  @IsNotEmpty()
  DATABASE_PASSWORD: string;

  @IsString()
  @IsNotEmpty()
  DATABASE_NAME: string;

  @IsBase64()
  @ValidateBy({
    name: 'jwtSecretMinBytes',
    validator: {
      validate: (value: unknown) =>
        typeof value === 'string' && Buffer.from(value, 'base64').length >= JWT_SECRET_MIN_BYTES,
      defaultMessage: () => `JWT_SECRET must decode to at least ${JWT_SECRET_MIN_BYTES} bytes`,
    },
  })
  JWT_SECRET: string;

  @ToNumber()
  @IsInt()
  PORT: number = DEFAULT_PORT;
}

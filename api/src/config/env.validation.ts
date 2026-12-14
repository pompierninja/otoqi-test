import { plainToInstance, Transform } from 'class-transformer';
import { IsBase64, IsInt, IsNotEmpty, IsString, ValidateBy, validateSync } from 'class-validator';
import { DEFAULT_DATABASE_PORT } from '../database/database.constants.js';

export const DEFAULT_PORT = 3000;
// RFC 7518 §3.2: an HS256 key is at least as long as the hash output.
export const JWT_SECRET_MIN_BYTES = 32;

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

export function validateEnvironment(config: Record<string, unknown>): EnvironmentVariables {
  const environment = plainToInstance(EnvironmentVariables, config);
  const messages = validateSync(environment).flatMap(({ constraints = {} }) =>
    Object.values(constraints),
  );
  if (messages.length > 0) {
    throw new Error(messages.join('; '));
  }
  return environment;
}

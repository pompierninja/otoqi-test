import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { EnvironmentVariables } from './environment-variables.js';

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

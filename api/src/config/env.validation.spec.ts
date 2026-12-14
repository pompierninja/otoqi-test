import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { DEFAULT_DATABASE_PORT } from '../database/database.constants.js';
import { DEFAULT_PORT, JWT_SECRET_MIN_BYTES } from './config.constants.js';
import { validateEnvironment } from './env.validation.js';

const DATABASE = {
  DATABASE_HOST: '127.0.0.1',
  DATABASE_USER: 'otoqi',
  DATABASE_PASSWORD: 'otoqi',
  DATABASE_NAME: 'otoqi',
};
const DATABASE_PORT = 5434;
const JWT_SECRET = randomBytes(JWT_SECRET_MIN_BYTES).toString('base64');
const PORT = 8080;

describe('validateEnvironment', () => {
  it('accepts a complete environment', () => {
    expect(
      validateEnvironment({
        ...DATABASE,
        DATABASE_PORT: String(DATABASE_PORT),
        JWT_SECRET,
        PORT: String(PORT),
      }),
    ).toEqual({ ...DATABASE, DATABASE_PORT, JWT_SECRET, PORT });
  });

  it.each(['DATABASE_HOST', 'DATABASE_USER', 'DATABASE_PASSWORD', 'DATABASE_NAME'])(
    'rejects a missing %s',
    (name) => {
      const environment = Object.fromEntries(
        Object.entries({ ...DATABASE, JWT_SECRET }).filter(([key]) => key !== name),
      );

      expect(() => validateEnvironment(environment)).toThrow(new RegExp(name));
    },
  );

  it('rejects a JWT_SECRET under 32 bytes once decoded', () => {
    const shortSecret = randomBytes(JWT_SECRET_MIN_BYTES - 1).toString('base64');

    expect(() => validateEnvironment({ ...DATABASE, JWT_SECRET: shortSecret })).toThrow(
      /JWT_SECRET/,
    );
  });

  it('rejects a JWT_SECRET that is not base64', () => {
    expect(() => validateEnvironment({ ...DATABASE, JWT_SECRET: `${JWT_SECRET}!` })).toThrow(
      /JWT_SECRET/,
    );
  });

  it('defaults PORT to 3000 and DATABASE_PORT to 5432', () => {
    const environment = validateEnvironment({ ...DATABASE, JWT_SECRET });

    expect(environment.PORT).toBe(DEFAULT_PORT);
    expect(environment.DATABASE_PORT).toBe(DEFAULT_DATABASE_PORT);
  });
});

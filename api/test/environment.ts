import { randomBytes } from 'node:crypto';
import { inject } from 'vitest';
import { JWT_SECRET_MIN_BYTES } from '../src/config/config.constants.js';

Object.assign(process.env, inject('databaseEnvironment'));
process.env.JWT_SECRET = randomBytes(JWT_SECRET_MIN_BYTES).toString('base64');

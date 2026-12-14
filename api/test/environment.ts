import { randomBytes } from 'node:crypto';
import { JWT_SECRET_MIN_BYTES } from '../src/config/env.validation.js';

process.env.DATABASE_HOST = '127.0.0.1';
process.env.DATABASE_PORT = '5434';
process.env.DATABASE_USER = 'otoqi';
process.env.DATABASE_PASSWORD = 'otoqi';
process.env.DATABASE_NAME = 'otoqi';
process.env.JWT_SECRET = randomBytes(JWT_SECRET_MIN_BYTES).toString('base64');

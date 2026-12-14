import { Prisma } from '../generated/prisma/client.js';
import { PRISMA_RECORD_NOT_FOUND } from './database.constants.js';

export function isRecordNotFound(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === PRISMA_RECORD_NOT_FOUND
  );
}

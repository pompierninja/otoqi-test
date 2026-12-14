import { readFile } from 'node:fs/promises';
import { hash } from 'argon2';
import type { Prisma, PrismaClient } from '../generated/prisma/client.js';
import { type Country, Role, type TransportStatus } from '../generated/prisma/enums.js';
import { ARGON2_OPTIONS } from '../modules/auth/auth.constants.js';

const TRANSPORTS_CSV = new URL('./seed-data/transports.csv', import.meta.url);
const LINE_BREAK = /\r?\n/;
const FIELD_SEPARATOR = ';';
const FIELDS_PER_LINE = 8;
const FIRST_ROW_LINE_NUMBER = 2;

// The brief's test accounts: it publishes their passwords.
export const DEMO_USERS = [
  { email: 'admin@otoqi.com', password: 'Admin2024!', role: Role.admin },
  { email: 'viewer@otoqi.com', password: 'Viewer2024!', role: Role.viewer },
] as const;

export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  const transports = parseTransportsCsv(await readFile(TRANSPORTS_CSV, 'utf8'));
  const users = await Promise.all(
    DEMO_USERS.map(async ({ email, password, role }) => ({
      email,
      role,
      password_hash: await hash(password, ARGON2_OPTIONS),
    })),
  );
  // ON CONFLICT DO NOTHING: a row that exists, an admin's change included, is never overwritten.
  await prisma.transport.createMany({ data: transports, skipDuplicates: true });
  await prisma.user.createMany({ data: users, skipDuplicates: true });
}

export function parseTransportsCsv(csv: string): Prisma.TransportCreateManyInput[] {
  const [, ...rows] = csv.split(LINE_BREAK);
  return rows.flatMap((row, index) =>
    row === '' ? [] : [parseTransport(row, index + FIRST_ROW_LINE_NUMBER)],
  );
}

function parseTransport(row: string, lineNumber: number): Prisma.TransportCreateManyInput {
  const fields = row.split(FIELD_SEPARATOR);
  if (fields.length !== FIELDS_PER_LINE) {
    throw new Error(
      `Transports CSV line ${lineNumber} has ${fields.length} fields, expected ${FIELDS_PER_LINE}`,
    );
  }
  const [
    id,
    vehicle_plate,
    from_location,
    to_location,
    driver_name,
    status,
    scheduled_at,
    country,
  ] = fields;
  // The columns are Postgres enums: a value outside the set fails the insert.
  return {
    id,
    vehicle_plate,
    from_location,
    to_location,
    driver_name,
    status: status as TransportStatus,
    scheduled_at: new Date(scheduled_at),
    country: country as Country,
  };
}

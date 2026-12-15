import { readFile } from 'node:fs/promises';
import { hash } from 'argon2';
import type { Prisma, PrismaClient } from '../generated/prisma/client.js';
import { Country, TransportStatus } from '../generated/prisma/enums.js';
import { ARGON2_OPTIONS } from '../modules/auth/auth.constants.js';
import { DEMO_USERS } from './demo-users.js';

const TRANSPORTS_CSV = new URL('./seed-data/transports.csv', import.meta.url);
const LINE_BREAK = /\r?\n/;
const FIELD_SEPARATOR = ';';
const FIELDS_PER_LINE = 8;
const FIRST_ROW_LINE_NUMBER = 2;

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

/** The dataset's CSV as rows to insert, skipping the header and blank lines; a bad line throws. */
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
  return {
    id,
    vehicle_plate,
    from_location,
    to_location,
    driver_name,
    status: enumValue(TransportStatus, status, 'status', lineNumber),
    scheduled_at: new Date(scheduled_at),
    country: enumValue(Country, country, 'country', lineNumber),
  };
}

/** A CSV cell as one of the enum's values, else an error naming its line: no bad row goes in. */
function enumValue<Value extends string>(
  values: Record<string, Value>,
  value: string,
  field: keyof Prisma.TransportCreateManyInput,
  lineNumber: number,
): Value {
  const known = Object.values(values).find((candidate) => candidate === value);
  if (known === undefined) {
    throw new Error(`Transports CSV line ${lineNumber}: unknown ${field} '${value}'`);
  }
  return known;
}

import { describe, expect, it } from 'vitest';
import { Country, TransportStatus } from '../generated/prisma/enums.js';
import { parseTransportsCsv } from './seed.js';

const HEADER = 'id;vehicle_plate;from_location;to_location;driver_name;status;scheduled_at;country';
const ROW =
  'TRP-001;VX-658-CS;Bilbao Casco Viejo;Getxo;Carlos García;Start;2025-05-18T08:00:00Z;ES';
const TRANSPORT = {
  id: 'TRP-001',
  vehicle_plate: 'VX-658-CS',
  from_location: 'Bilbao Casco Viejo',
  to_location: 'Getxo',
  driver_name: 'Carlos García',
  status: TransportStatus.Start,
  scheduled_at: new Date('2025-05-18T08:00:00Z'),
  country: Country.ES,
};

describe('parseTransportsCsv', () => {
  it('parses the header and one row into a transport', () => {
    expect(parseTransportsCsv(`${HEADER}\n${ROW}`)).toEqual([TRANSPORT]);
  });

  it.each([
    { name: 'CRLF', lineBreak: '\r\n' },
    { name: 'LF', lineBreak: '\n' },
  ])('accepts $name line endings', ({ lineBreak }) => {
    expect(parseTransportsCsv(`${HEADER}${lineBreak}${ROW}${lineBreak}`)).toEqual([TRANSPORT]);
  });

  it('skips empty lines', () => {
    expect(parseTransportsCsv([HEADER, '', ROW, '', ''].join('\n'))).toEqual([TRANSPORT]);
  });

  it.each([
    { name: 'fewer', line: 'TRP-002;RG-833-UW' },
    { name: 'more', line: `${ROW};extra` },
  ])('throws on a line with $name than eight fields, naming its line number', ({ line }) => {
    expect(() => parseTransportsCsv([HEADER, ROW, '', line].join('\n'))).toThrow(/line 4\b/);
  });

  it.each([
    { field: 'status', value: 'Done', line: ROW.replace(';Start;', ';Done;') },
    { field: 'country', value: 'GB', line: ROW.replace(/;ES$/, ';GB') },
  ])('throws on an unknown $field, naming its line and the value', ({ field, value, line }) => {
    expect(() => parseTransportsCsv([HEADER, ROW, line].join('\n'))).toThrow(
      `Transports CSV line 3: unknown ${field} '${value}'`,
    );
  });
});

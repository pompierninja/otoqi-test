import { describe, expect, it } from 'vitest';
import { databaseUrl } from './database-url.js';

const DATABASE = {
  DATABASE_PORT: 5432,
  DATABASE_USER: 'otoqi',
  DATABASE_NAME: 'otoqi',
};

describe('databaseUrl', () => {
  it('encodes credentials for a TCP host', () => {
    expect(
      databaseUrl({ ...DATABASE, DATABASE_HOST: 'db.internal', DATABASE_PASSWORD: 'p@ss/word' }),
    ).toBe('postgresql://otoqi:p%40ss%2Fword@db.internal:5432/otoqi');
  });

  it('puts a socket directory in the host parameter', () => {
    expect(
      databaseUrl({
        ...DATABASE,
        DATABASE_HOST: '/cloudsql/project:region:instance',
        DATABASE_PASSWORD: 'secret',
      }),
    ).toBe(
      'postgresql://otoqi:secret@localhost:5432/otoqi?host=%2Fcloudsql%2Fproject%3Aregion%3Ainstance',
    );
  });
});

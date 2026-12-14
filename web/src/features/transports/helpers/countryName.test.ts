import { describe, expect, it } from 'vitest';
import { Country } from '../types/country';
import { countryName } from './countryName';

describe('countryName', () => {
  it.each([
    [Country.FR, 'France'],
    [Country.DE, 'Germany'],
    [Country.IT, 'Italy'],
    [Country.ES, 'Spain'],
  ])('names %s as %s', (code, name) => {
    expect(countryName(code)).toBe(name);
  });
});

import { APP_LOCALE } from '../transports.constants';
import type { Country } from '../types/country';

const regionNames = new Intl.DisplayNames(APP_LOCALE, { type: 'region' });

export function countryName(code: Country): string {
  return regionNames.of(code) ?? code;
}

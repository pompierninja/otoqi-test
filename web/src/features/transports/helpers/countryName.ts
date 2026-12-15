import { APP_LOCALE } from '../transports.constants';
import type { Country } from '../types/country';

const regionNames = new Intl.DisplayNames(APP_LOCALE, { type: 'region' });

/** A country's English name from the browser's Intl data, so no names ship; its code if unknown. */
export function countryName(code: Country): string {
  return regionNames.of(code) ?? code;
}

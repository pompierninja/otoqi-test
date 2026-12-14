import type { ReactElement } from 'react';
import { Country } from '../types/country';
import type { CountryFlagProps } from '../types/countryFlagProps';
import styles from './CountryFlag.module.css';

// 3:2, every flag drawn at one size. Twelve units high, so three bands and Spain's 1:2:1 fall on
// whole units.
const VIEW_BOX = '0 0 18 12';

// Artwork, not interface colours: each flag's bands in its national colours.
const BANDS: Record<Country, ReactElement> = {
  [Country.FR]: (
    <>
      <rect width="6" height="12" fill="#000091" />
      <rect x="6" width="6" height="12" fill="#ffffff" />
      <rect x="12" width="6" height="12" fill="#e1000f" />
    </>
  ),
  [Country.DE]: (
    <>
      <rect width="18" height="4" fill="#000000" />
      <rect y="4" width="18" height="4" fill="#dd0000" />
      <rect y="8" width="18" height="4" fill="#ffce00" />
    </>
  ),
  [Country.IT]: (
    <>
      <rect width="6" height="12" fill="#009246" />
      <rect x="6" width="6" height="12" fill="#ffffff" />
      <rect x="12" width="6" height="12" fill="#ce2b37" />
    </>
  ),
  [Country.ES]: (
    <>
      <rect width="18" height="12" fill="#aa151b" />
      <rect y="3" width="18" height="6" fill="#f1bf00" />
    </>
  ),
};

// The country's name is always written beside it, so the flag says nothing itself.
export function CountryFlag({ country }: CountryFlagProps) {
  return (
    <svg className={styles.flag} viewBox={VIEW_BOX} aria-hidden>
      {BANDS[country]}
    </svg>
  );
}

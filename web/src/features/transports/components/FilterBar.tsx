import { GlobeHemisphereEastIcon, PulseIcon } from '@phosphor-icons/react';
import type { Key } from 'react-aria-components';
import { Button } from '../../../shared/ui/Button';
import { ComboBox } from '../../../shared/ui/ComboBox';
import { ComboBoxItem } from '../../../shared/ui/ComboBoxItem';
import { ButtonVariant } from '../../../shared/ui/ui.constants';
import { countryName } from '../helpers/countryName';
import { findOption } from '../helpers/findOption';
import { isFiltered } from '../helpers/isFiltered';
import { TRANSPORT_STATUSES } from '../transports.constants';
import { STATUS_LABEL, TRANSPORTS_COPY } from '../transports.copy';
import { Country } from '../types/country';
import type { FilterBarProps } from '../types/filterBarProps';
import { CountryFlag } from './CountryFlag';
import styles from './FilterBar.module.css';
import { StatusBadge } from './StatusBadge';

const COUNTRIES = Object.values(Country);
// "All" is no status and no country: choosing it leaves the filter undefined.
const ALL = 'all';

export function FilterBar({ filters, onChange }: FilterBarProps) {
  function handleStatusChange(key: Key): void {
    onChange({ ...filters, status: findOption(TRANSPORT_STATUSES, String(key)) });
  }

  function handleCountryChange(key: Key): void {
    onChange({ ...filters, country: findOption(COUNTRIES, String(key)) });
  }

  function handleReset(): void {
    onChange({});
  }

  return (
    <div className={styles.bar}>
      <div className={styles.filter}>
        <ComboBox
          label={TRANSPORTS_COPY.statusFilter}
          icon={<PulseIcon />}
          selectedKey={filters.status ?? ALL}
          onSelectionChange={handleStatusChange}
        >
          <ComboBoxItem id={ALL} textValue={TRANSPORTS_COPY.all}>
            {TRANSPORTS_COPY.all}
          </ComboBoxItem>
          {TRANSPORT_STATUSES.map((status) => (
            <ComboBoxItem key={status} id={status} textValue={STATUS_LABEL[status]}>
              <StatusBadge status={status} />
            </ComboBoxItem>
          ))}
        </ComboBox>
      </div>
      <div className={styles.filter}>
        <ComboBox
          label={TRANSPORTS_COPY.countryFilter}
          icon={
            filters.country ? (
              <CountryFlag country={filters.country} />
            ) : (
              <GlobeHemisphereEastIcon />
            )
          }
          selectedKey={filters.country ?? ALL}
          onSelectionChange={handleCountryChange}
        >
          <ComboBoxItem id={ALL} textValue={TRANSPORTS_COPY.all}>
            {TRANSPORTS_COPY.all}
          </ComboBoxItem>
          {COUNTRIES.map((country) => (
            <ComboBoxItem key={country} id={country} textValue={countryName(country)}>
              <CountryFlag country={country} />
              {countryName(country)}
            </ComboBoxItem>
          ))}
        </ComboBox>
      </div>
      <div className={styles.reset}>
        <Button
          type="button"
          variant={ButtonVariant.Outline}
          disabled={!isFiltered(filters)}
          onClick={handleReset}
        >
          {TRANSPORTS_COPY.reset}
        </Button>
      </div>
    </div>
  );
}

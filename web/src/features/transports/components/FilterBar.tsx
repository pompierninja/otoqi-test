import { GlobeHemisphereEastIcon, PulseIcon } from '@phosphor-icons/react';
import type { ChangeEvent } from 'react';
import { Button } from '../../../shared/ui/Button';
import { Select } from '../../../shared/ui/Select';
import { ButtonVariant } from '../../../shared/ui/ui.constants';
import { countryName } from '../helpers/countryName';
import { findOption } from '../helpers/findOption';
import { TRANSPORT_STATUSES } from '../transports.constants';
import { STATUS_LABEL, TRANSPORTS_COPY } from '../transports.copy';
import { Country } from '../types/country';
import type { FilterBarProps } from '../types/filterBarProps';
import styles from './FilterBar.module.css';

const COUNTRIES = Object.values(Country);
// "All" matches no status and no country, so its filter is left undefined.
const ALL = '';

export function FilterBar({ filters, onChange }: FilterBarProps) {
  const isFiltered = filters.status !== undefined || filters.country !== undefined;

  function handleStatusChange(event: ChangeEvent<HTMLSelectElement>): void {
    onChange({ ...filters, status: findOption(TRANSPORT_STATUSES, event.target.value) });
  }

  function handleCountryChange(event: ChangeEvent<HTMLSelectElement>): void {
    onChange({ ...filters, country: findOption(COUNTRIES, event.target.value) });
  }

  function handleReset(): void {
    onChange({});
  }

  return (
    <div className={styles.bar}>
      <div className={styles.filter}>
        <Select
          label={TRANSPORTS_COPY.statusFilter}
          icon={PulseIcon}
          value={filters.status ?? ALL}
          onChange={handleStatusChange}
        >
          <option value={ALL}>{TRANSPORTS_COPY.all}</option>
          {TRANSPORT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABEL[status]}
            </option>
          ))}
        </Select>
      </div>
      <div className={styles.filter}>
        <Select
          label={TRANSPORTS_COPY.countryFilter}
          icon={GlobeHemisphereEastIcon}
          value={filters.country ?? ALL}
          onChange={handleCountryChange}
        >
          <option value={ALL}>{TRANSPORTS_COPY.all}</option>
          {COUNTRIES.map((country) => (
            <option key={country} value={country}>
              {countryName(country)}
            </option>
          ))}
        </Select>
      </div>
      <Button
        type="button"
        variant={ButtonVariant.Outline}
        disabled={!isFiltered}
        onClick={handleReset}
      >
        {TRANSPORTS_COPY.reset}
      </Button>
    </div>
  );
}

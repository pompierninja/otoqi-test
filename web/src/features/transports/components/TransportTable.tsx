import { CaretDownIcon, CaretUpDownIcon, CaretUpIcon, type Icon } from '@phosphor-icons/react';
import { Avatar } from '../../../shared/ui/Avatar';
import { CopyableText } from '../../../shared/ui/CopyableText';
import { SkeletonRows } from '../../../shared/ui/SkeletonRows';
import { useCan } from '../../auth/hooks/useCan';
import { Permission } from '../../auth/types/permission';
import { countryName } from '../helpers/countryName';
import { formatScheduledAt } from '../helpers/formatScheduledAt';
import { ARIA_SORT } from '../transports.constants';
import { COLUMN_LABEL } from '../transports.copy';
import type { SortKey } from '../types/sortKey';
import { SortOrder } from '../types/sortOrder';
import type { TransportTableProps } from '../types/transportTableProps';
import { CountryFlag } from './CountryFlag';
import { StatusBadge } from './StatusBadge';
import { StatusSelect } from './StatusSelect';
import styles from './TransportTable.module.css';

// The brief's columns, in its order.
const COLUMNS: readonly SortKey[] = [
  'id',
  'vehicle_plate',
  'from_location',
  'to_location',
  'driver_name',
  'status',
  'scheduled_at',
  'country',
];

// About a screenful: enough to fill the card before the data arrives.
const SKELETON_ROW_COUNT = 10;

const SORT_ICON: Record<SortOrder, Icon> = {
  [SortOrder.Ascending]: CaretUpIcon,
  [SortOrder.Descending]: CaretDownIcon,
};

export function TransportTable({ transports, stale, sort, onSortChange }: TransportTableProps) {
  const canUpdateStatus = useCan(Permission.TransportsUpdateStatus);

  // A new column starts ascending; the sorted column flips.
  function handleSort(key: SortKey): void {
    const flips = key === sort.key && sort.order === SortOrder.Ascending;
    onSortChange({ key, order: flips ? SortOrder.Descending : SortOrder.Ascending });
  }

  return (
    <div className={styles.card}>
      <table className={styles.table} aria-busy={transports === undefined || stale}>
        <thead>
          <tr>
            {COLUMNS.map((key) => {
              const isSorted = key === sort.key;
              const SortIcon = isSorted ? SORT_ICON[sort.order] : CaretUpDownIcon;
              return (
                <th key={key} scope="col" aria-sort={isSorted ? ARIA_SORT[sort.order] : undefined}>
                  <button
                    type="button"
                    className={styles.sortButton}
                    onClick={() => handleSort(key)}
                  >
                    {COLUMN_LABEL[key]}
                    <SortIcon className={styles.sortIcon} aria-hidden />
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        {transports === undefined ? (
          <SkeletonRows rows={SKELETON_ROW_COUNT} columns={COLUMNS.length} />
        ) : (
          <tbody className={styles.rows} data-stale={stale || undefined}>
            {transports.map((transport) => {
              const scheduled = formatScheduledAt(transport.scheduled_at);
              return (
                <tr key={transport.id}>
                  <th scope="row" className={styles.code}>
                    <CopyableText text={transport.id} label={COLUMN_LABEL.id} />
                  </th>
                  <td className={styles.code}>
                    <CopyableText
                      text={transport.vehicle_plate}
                      label={COLUMN_LABEL.vehicle_plate}
                    />
                  </td>
                  <td>{transport.from_location}</td>
                  <td>{transport.to_location}</td>
                  <td>
                    <span className={styles.marked}>
                      <Avatar name={transport.driver_name} />
                      {transport.driver_name}
                    </span>
                  </td>
                  <td>
                    {canUpdateStatus ? (
                      <StatusSelect transport={transport} />
                    ) : (
                      <StatusBadge status={transport.status} />
                    )}
                  </td>
                  <td>
                    <time dateTime={transport.scheduled_at}>
                      {scheduled.date} <span className={styles.time}>{scheduled.time}</span>
                    </time>
                  </td>
                  <td>
                    <span className={styles.marked}>
                      <CountryFlag country={transport.country} />
                      {countryName(transport.country)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        )}
      </table>
    </div>
  );
}

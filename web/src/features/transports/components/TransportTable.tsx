import { CaretDownIcon, CaretUpDownIcon, CaretUpIcon, type Icon } from '@phosphor-icons/react';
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

export function TransportTable({ transports, sort, onSortChange }: TransportTableProps) {
  const canUpdateStatus = useCan(Permission.TransportsUpdateStatus);

  // A new column starts ascending; the sorted column flips.
  function handleSort(key: SortKey): void {
    const flips = key === sort.key && sort.order === SortOrder.Ascending;
    onSortChange({ key, order: flips ? SortOrder.Descending : SortOrder.Ascending });
  }

  return (
    <div className={styles.card}>
      <table className={styles.table} aria-busy={transports === undefined}>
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
          <tbody>
            {transports.map((transport) => (
              <tr key={transport.id}>
                <th scope="row">{transport.id}</th>
                <td>{transport.vehicle_plate}</td>
                <td>{transport.from_location}</td>
                <td>{transport.to_location}</td>
                <td>{transport.driver_name}</td>
                <td>
                  {canUpdateStatus ? (
                    <StatusSelect transport={transport} />
                  ) : (
                    <StatusBadge status={transport.status} />
                  )}
                </td>
                <td>{formatScheduledAt(transport.scheduled_at)}</td>
                <td>{countryName(transport.country)}</td>
              </tr>
            ))}
          </tbody>
        )}
      </table>
    </div>
  );
}

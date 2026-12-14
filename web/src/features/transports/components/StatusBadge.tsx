import { STATUS_TONE } from '../transports.constants';
import { STATUS_LABEL } from '../transports.copy';
import type { StatusBadgeProps } from '../types/statusBadgeProps';
import styles from './StatusBadge.module.css';

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={styles.badge} data-tone={STATUS_TONE[status]}>
      {STATUS_LABEL[status]}
    </span>
  );
}

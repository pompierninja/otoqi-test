import type { EmptyStateProps } from '../types/emptyStateProps';
import styles from './EmptyState.module.css';

export function EmptyState({ icon: Icon, message, action }: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      <Icon className={styles.icon} aria-hidden />
      <p role="status" className={styles.message}>
        {message}
      </p>
      {action}
    </div>
  );
}

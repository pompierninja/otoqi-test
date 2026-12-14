import type { FieldProps } from '../types/fieldProps';
import styles from './Field.module.css';

export function Field({ label, icon: Icon, controlId, children }: FieldProps) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={controlId}>
        {label}
      </label>
      <div className={styles.control}>
        <Icon className={styles.icon} aria-hidden />
        {children}
      </div>
    </div>
  );
}

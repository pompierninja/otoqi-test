import { CircleNotchIcon } from '@phosphor-icons/react';
import styles from './Spinner.module.css';

// Always beside a label that says what is happening, so it says nothing itself.
export function Spinner() {
  return <CircleNotchIcon className={styles.spinner} aria-hidden />;
}

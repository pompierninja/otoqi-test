import type { PropsWithChildren } from 'react';
import styles from './ErrorMessage.module.css';

export function ErrorMessage({ children }: PropsWithChildren) {
  return (
    <p role="alert" className={styles.message}>
      {children}
    </p>
  );
}

import type { PropsWithChildren } from 'react';
import styles from './VisuallyHidden.module.css';

// Read by assistive technology, not drawn: what a sighted user already sees in an icon or a layout.
export function VisuallyHidden({ children }: PropsWithChildren) {
  return <span className={styles.hidden}>{children}</span>;
}

import type { SkeletonRowsProps } from '../types/skeletonRowsProps';
import styles from './SkeletonRows.module.css';

// Rows of the table they stand in for, so they take its row height and the data moves nothing.
// Their places never change, so their indexes are stable keys.
export function SkeletonRows({ rows, columns }: SkeletonRowsProps) {
  return (
    <tbody aria-hidden className={styles.skeleton}>
      {Array.from({ length: rows }, (_, row) => (
        <tr key={row}>
          {Array.from({ length: columns }, (_, column) => (
            <td key={column}>
              <span className={styles.bar} />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  );
}

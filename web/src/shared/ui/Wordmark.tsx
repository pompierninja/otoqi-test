import { UI_COPY } from './ui.copy';
import styles from './Wordmark.module.css';

export function Wordmark() {
  return <p className={styles.wordmark}>{UI_COPY.wordmark}</p>;
}
